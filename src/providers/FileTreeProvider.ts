import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { FileTreeItem } from '../models/FileTreeItem';

export class FileTreeProvider implements vscode.TreeDataProvider<FileTreeItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<FileTreeItem | undefined | null | void>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

    private treeView: vscode.TreeView<FileTreeItem> | undefined;
    private excludePatterns = ['node_modules', '.git', 'dist', '.vscode'];

    setTreeView(treeView: vscode.TreeView<FileTreeItem>): void {
        this.treeView = treeView;
    }

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: FileTreeItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: FileTreeItem): Promise<FileTreeItem[]> {
        if (!vscode.workspace.workspaceFolders) {
            return [];
        }

        let targetPath: string;

        if (!element) {
            if (vscode.workspace.workspaceFolders.length === 1) {
                targetPath = vscode.workspace.workspaceFolders[0].uri.fsPath;
            } else {
                return vscode.workspace.workspaceFolders.map(folder =>
                    new FileTreeItem(
                        folder.uri,
                        true,
                        vscode.TreeItemCollapsibleState.Collapsed
                    )
                );
            }
        } else {
            targetPath = element.resourceUri.fsPath;
        }

        return this.getFilesInDirectory(targetPath);
    }

    private async getFilesInDirectory(dirPath: string): Promise<FileTreeItem[]> {
        try {
            const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
            const items: FileTreeItem[] = [];

            for (const entry of entries) {
                if (this.excludePatterns.includes(entry.name)) {
                    continue;
                }
                if (entry.name.startsWith('.')) {
                    continue;
                }

                const entryPath = path.join(dirPath, entry.name);
                const uri = vscode.Uri.file(entryPath);
                const isDir = entry.isDirectory();
                const collapsibleState = isDir
                    ? vscode.TreeItemCollapsibleState.Collapsed
                    : vscode.TreeItemCollapsibleState.None;

                items.push(new FileTreeItem(uri, isDir, collapsibleState));
            }

            items.sort((a, b) => {
                if (a.isDirectory && !b.isDirectory) return -1;
                if (!a.isDirectory && b.isDirectory) return 1;
                return a.label!.toString().localeCompare(b.label!.toString());
            });

            return items;
        } catch (error) {
            console.error('Error reading directory:', error);
            return [];
        }
    }

    async revealMatches(matchingUris: vscode.Uri[]): Promise<void> {
        if (!this.treeView || matchingUris.length === 0) {
            return;
        }

        for (const uri of matchingUris.slice(0, 50)) {
            try {
                const item = new FileTreeItem(
                    uri,
                    false,
                    vscode.TreeItemCollapsibleState.None
                );
                await this.treeView.reveal(item, {
                    expand: true,
                    select: false,
                    focus: false
                });
            } catch {
                // Item might not be in view yet
            }
        }
    }

    getParent(element: FileTreeItem): vscode.ProviderResult<FileTreeItem> {
        const parentPath = path.dirname(element.resourceUri.fsPath);
        const workspaceFolder = vscode.workspace.getWorkspaceFolder(element.resourceUri);

        if (!workspaceFolder) return undefined;

        if (parentPath === workspaceFolder.uri.fsPath) {
            return undefined;
        }

        return new FileTreeItem(
            vscode.Uri.file(parentPath),
            true,
            vscode.TreeItemCollapsibleState.Collapsed
        );
    }
}
