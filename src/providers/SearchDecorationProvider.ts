import * as vscode from 'vscode';

export class SearchDecorationProvider implements vscode.FileDecorationProvider {
    private _onDidChangeFileDecorations = new vscode.EventEmitter<vscode.Uri | vscode.Uri[] | undefined>();
    readonly onDidChangeFileDecorations = this._onDidChangeFileDecorations.event;

    private matchingUris: Set<string> = new Set();
    private matchCounts: Map<string, number> = new Map();

    dispose(): void {
        this._onDidChangeFileDecorations.dispose();
    }

    provideFileDecoration(uri: vscode.Uri): vscode.ProviderResult<vscode.FileDecoration> {
        const uriString = uri.toString();

        if (this.matchingUris.has(uriString)) {
            const count = this.matchCounts.get(uriString) || 0;

            return {
                badge: count > 99 ? '99+' : count.toString(),
                color: new vscode.ThemeColor('visualsearch.matchHighlight'),
                tooltip: `${count} match${count !== 1 ? 'es' : ''} found`,
                propagate: false
            };
        }

        return undefined;
    }

    updateMatches(results: { uri: vscode.Uri; count: number }[]): void {
        const previousUris = new Set(this.matchingUris);

        this.matchingUris.clear();
        this.matchCounts.clear();

        for (const result of results) {
            const uriString = result.uri.toString();
            this.matchingUris.add(uriString);
            this.matchCounts.set(uriString, result.count);
        }

        const changedUris: vscode.Uri[] = [];

        for (const uriString of previousUris) {
            if (!this.matchingUris.has(uriString)) {
                changedUris.push(vscode.Uri.parse(uriString));
            }
        }

        for (const result of results) {
            changedUris.push(result.uri);
        }

        if (changedUris.length > 0) {
            this._onDidChangeFileDecorations.fire(changedUris);
        }
    }

    clearMatches(): void {
        const previousUris = Array.from(this.matchingUris).map(s => vscode.Uri.parse(s));
        this.matchingUris.clear();
        this.matchCounts.clear();

        if (previousUris.length > 0) {
            this._onDidChangeFileDecorations.fire(previousUris);
        }
    }

    getMatchingUris(): vscode.Uri[] {
        return Array.from(this.matchingUris).map(s => vscode.Uri.parse(s));
    }
}
