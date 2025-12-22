import * as vscode from 'vscode';
import * as path from 'path';

export class FileTreeItem extends vscode.TreeItem {
    constructor(
        public readonly resourceUri: vscode.Uri,
        public readonly isDirectory: boolean,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState
    ) {
        super(resourceUri, collapsibleState);

        this.label = path.basename(resourceUri.fsPath);
        this.contextValue = isDirectory ? 'folder' : 'file';

        if (!isDirectory) {
            this.command = {
                command: 'vscode.open',
                title: 'Open File',
                arguments: [resourceUri]
            };
        }

        this.iconPath = isDirectory
            ? vscode.ThemeIcon.Folder
            : vscode.ThemeIcon.File;
    }
}
