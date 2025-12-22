import * as vscode from "vscode";
import { SearchService } from "../services/SearchService";
import { SearchDecorationProvider } from "../providers/SearchDecorationProvider";
import { FileTreeProvider } from "../providers/FileTreeProvider";

export class SidebarProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = "visualsearch.sidebarView";

  constructor(
    private readonly _extensionUri: vscode.Uri,
    private readonly searchService: SearchService,
    private readonly decorationProvider: SearchDecorationProvider,
    private readonly fileTreeProvider: FileTreeProvider
  ) { }

  public async performSearch(query: string, include?: string, exclude?: string, useDefaultExcludes?: boolean): Promise<void> {
    if (!query) {
      this.decorationProvider.clearMatches();
      return;
    }

    const results = await this.searchService.search(query, {
      include: include || undefined,
      exclude: exclude || undefined,
      useDefaultExcludes: useDefaultExcludes ?? false
    });

    this.decorationProvider.updateMatches(
      results.map(r => ({ uri: r.uri, count: r.count }))
    );

    const matchingUris = results.map(r => r.uri);
    await this.fileTreeProvider.revealMatches(matchingUris);
  }

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ) {
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri],
    };

    webviewView.webview.html = this._getHtmlForWebview();

    webviewView.webview.onDidReceiveMessage(async (message) => {
      if (message.command === 'search') {
        await this.performSearch(message.query, message.include, message.exclude, message.useDefaultExcludes);
      } else if (message.command === 'clear') {
        this.decorationProvider.clearMatches();
      }
    });
  }

  private _getHtmlForWebview() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Visual Search</title>
    <style>
        body {
            padding: 10px;
            color: var(--vscode-foreground);
            font-family: var(--vscode-font-family);
        }
        .search-container {
            display: flex;
            gap: 4px;
            margin-bottom: 8px;
        }
        .filter-row {
            display: flex;
            gap: 4px;
            margin-bottom: 4px;
        }
        .filter-row label {
            font-size: 11px;
            color: var(--vscode-descriptionForeground);
            min-width: 50px;
        }
        input {
            flex: 1;
            padding: 4px 8px;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            outline: none;
            font-size: 12px;
        }
        button {
            padding: 4px 12px;
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            cursor: pointer;
        }
        button:hover {
            background: var(--vscode-button-hoverBackground);
        }
        .clear-btn {
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
        }
        .icon-btn {
            padding: 4px 8px;
            background: transparent;
            border: 1px solid var(--vscode-input-border);
            color: var(--vscode-descriptionForeground);
            font-size: 14px;
            min-width: 28px;
        }
        .icon-btn:hover {
            background: var(--vscode-button-secondaryHoverBackground);
        }
        .icon-btn.active {
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border-color: var(--vscode-button-background);
        }
    </style>
</head>
<body>
    <div class="search-container">
        <input type="text" id="searchInput" placeholder="Search text..." />
        <button id="searchBtn">Search</button>
        <button id="clearBtn" class="clear-btn">Clear</button>
    </div>
    <div class="filter-row">
        <label>Include:</label>
        <input type="text" id="includeInput" placeholder="e.g. **/*.ts, src/**" />
    </div>
    <div class="filter-row">
        <label>Exclude:</label>
        <input type="text" id="excludeInput" placeholder="e.g. **/node_modules/**" />
        <button id="useExcludesBtn" class="icon-btn active" title="Use Exclude Settings and Ignore Files">⚙</button>
    </div>
    <script>
        const vscode = acquireVsCodeApi();
        const searchInput = document.getElementById('searchInput');
        const includeInput = document.getElementById('includeInput');
        const excludeInput = document.getElementById('excludeInput');
        const searchBtn = document.getElementById('searchBtn');
        const clearBtn = document.getElementById('clearBtn');
        const useExcludesBtn = document.getElementById('useExcludesBtn');

        let useDefaultExcludes = true;

        useExcludesBtn.addEventListener('click', () => {
            useDefaultExcludes = !useDefaultExcludes;
            useExcludesBtn.classList.toggle('active', useDefaultExcludes);
        });

        searchBtn.addEventListener('click', () => {
            const query = searchInput.value;
            if (!query) return;
            vscode.postMessage({
                command: 'search',
                query,
                include: includeInput.value,
                exclude: excludeInput.value,
                useDefaultExcludes
            });
        });

        clearBtn.addEventListener('click', () => {
            searchInput.value = '';
            vscode.postMessage({ command: 'clear' });
        });

        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                searchBtn.click();
            }
        });
    </script>
</body>
</html>`;
  }
}
