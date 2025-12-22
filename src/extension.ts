import * as vscode from 'vscode';
import { SidebarProvider } from './panels/SidebarProvider';
import { FileTreeProvider } from './providers/FileTreeProvider';
import { SearchDecorationProvider } from './providers/SearchDecorationProvider';
import { SearchService } from './services/SearchService';

export function activate(context: vscode.ExtensionContext) {
	console.log('VisualSearch extension is now active!');

	const searchService = new SearchService();
	const searchDecorationProvider = new SearchDecorationProvider();
	const fileTreeProvider = new FileTreeProvider();

	context.subscriptions.push(
		vscode.window.registerFileDecorationProvider(searchDecorationProvider)
	);

	const treeView = vscode.window.createTreeView('visualsearch.fileTree', {
		treeDataProvider: fileTreeProvider,
		showCollapseAll: true,
		canSelectMany: false
	});

	fileTreeProvider.setTreeView(treeView);
	context.subscriptions.push(treeView);

	const sidebarProvider = new SidebarProvider(
		context.extensionUri,
		searchService,
		searchDecorationProvider,
		fileTreeProvider
	);

	context.subscriptions.push(
		vscode.window.registerWebviewViewProvider(
			SidebarProvider.viewType,
			sidebarProvider
		)
	);

	context.subscriptions.push(
		vscode.commands.registerCommand('visualsearch.search', async () => {
			const query = await vscode.window.showInputBox({
				prompt: 'Enter search text',
				placeHolder: 'Search in files...'
			});

			if (query) {
				sidebarProvider.performSearch(query);
			}
		})
	);

	context.subscriptions.push(
		vscode.commands.registerCommand('visualsearch.clearSearch', () => {
			searchDecorationProvider.clearMatches();
		})
	);

	context.subscriptions.push(
		vscode.commands.registerCommand('visualsearch.refresh', () => {
			fileTreeProvider.refresh();
		})
	);
}

export function deactivate() { }
