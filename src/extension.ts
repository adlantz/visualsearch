import * as vscode from 'vscode';
import { SidebarProvider } from './panels/SidebarProvider';

export function activate(context: vscode.ExtensionContext) {
	console.log('Congratulations, your extension "visualsearch" is now active!');

	const sidebarProvider = new SidebarProvider(context.extensionUri);
	context.subscriptions.push(
		vscode.window.registerWebviewViewProvider(
			SidebarProvider.viewType,
			sidebarProvider
		)
	);

	const disposable = vscode.commands.registerCommand('visualsearch.helloWorld', () => {
		vscode.window.showInformationMessage('Hello World from Asher');
	});

	context.subscriptions.push(disposable);
}

// This method is called when your extension is deactivated
export function deactivate() { }
