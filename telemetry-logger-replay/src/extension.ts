import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

// Define the schema types
interface TelemetryEvent { d: number; type: string; data: string; }
interface ActiveSession { lastTime: number; log: TelemetryEvent[]; }

// State management for multi-file editing
const activeSessions = new Map<string, ActiveSession>();

export function activate(context: vscode.ExtensionContext) {

	// Event 1: The user types, marking the document as dirty
	let changeListener = vscode.workspace.onDidChangeTextDocument(event => {
		const doc = event.document;

		// Ignore output panels, terminal logs, and system files
		if (doc.uri.scheme !== 'file') return;

		// Fetch user preferences
		const config = vscode.workspace.getConfiguration('telemetryLogger');
		const trackedExtensions = config.get<string[]>('trackedExtensions', ['.md', '.txt']);
		const ext = path.extname(doc.fileName).toLowerCase();

		// Abort if the file type is not tracked or if the event has no text changes
		if (!trackedExtensions.includes(ext)) return;
		if (event.contentChanges.length === 0) return;

		const docUri = doc.uri.toString();
		let session = activeSessions.get(docUri);

		// Initialize a new logging session if this is the first edit since the last save
		if (!session) {
			session = { lastTime: Date.now(), log: [] };
			activeSessions.set(docUri, session);
		}

		const now = Date.now();
		// Failsafe: Set the delta of the very first keystroke in a session to 0ms. 
		// This prevents the playback engine from pausing for 10 hours if you left the file open overnight before typing.
		const delta = session.log.length === 0 ? 0 : now - session.lastTime;
		session.lastTime = now;

		const change = event.contentChanges[0];
		const text = change.text;
		const rangeLen = change.rangeLength;

		let type = '';
		let data = text;

		// Route the VS Code change events to the playback schema
		if (text.length === 0 && rangeLen > 0) {
			type = 'deleteContentBackward';
			data = '';
		} else if (text === '\n' || text === '\r\n') {
			type = 'insertParagraph';
			data = '\n';
		} else if (text.length > 1 && rangeLen === 0) {
			type = 'insertFromPaste';
		} else if (text.length === 1) {
			type = 'insertText';
		} else if (text.length > 0 && rangeLen > 0) {
			type = 'insertFromPaste'; // Handles highlighting a word and pasting over it
		}

		if (type) {
			session.log.push({ d: delta, type, data });
		}
	});

	// Event 2: The user saves the document
	// Event 2: The user saves the document
	let saveListener = vscode.workspace.onDidSaveTextDocument(doc => {
		const docUri = doc.uri.toString();
		const session = activeSessions.get(docUri);

		// Abort if we have no logged keystrokes for this file
		if (!session || session.log.length === 0) return;

		// Retrieve the root workspace folder for the current document
		const workspaceFolder = vscode.workspace.getWorkspaceFolder(doc.uri);
		if (!workspaceFolder) return; // Abort if the user is editing a file outside a workspace

		// Construct the path to the /telemetry-logger directory at the root
		const workspaceRoot = workspaceFolder.uri.fsPath;
		const telemetryDir = path.join(workspaceRoot, 'telemetry-logger');

		// Ensure the directory exists, create it if it doesn't
		if (!fs.existsSync(telemetryDir)) {
			fs.mkdirSync(telemetryDir, { recursive: true });
		}

		// Define the target JSON file inside the new directory (e.g., "chapter1.md.json")
		const baseFileName = path.basename(doc.fileName);
		const logFilePath = path.join(telemetryDir, `${baseFileName}.json`);

		let existingLog: TelemetryEvent[] = [];

		// Read and parse the historical data if the file already exists
		if (fs.existsSync(logFilePath)) {
			try {
				const fileContent = fs.readFileSync(logFilePath, 'utf8');
				existingLog = JSON.parse(fileContent);
			} catch (error) {
				console.error(`Failed to parse existing telemetry for ${doc.fileName}`, error);
			}
		}

		// Concat the new session data onto the historical data
		const mergedLog = existingLog.concat(session.log);

		// Write the merged data back to disk
		fs.writeFileSync(logFilePath, JSON.stringify(mergedLog));

		// Wipe the memory session so the next keystroke starts a fresh batch
		activeSessions.delete(docUri);
	});

	context.subscriptions.push(changeListener, saveListener);
}

export function deactivate() {
	// If VS Code is closed with unsaved files, we lose the dirty state.
	// By design, telemetry is discarded here because the text changes themselves were not saved.
	activeSessions.clear();
}