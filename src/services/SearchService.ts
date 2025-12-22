import * as vscode from 'vscode';

export interface SearchMatch {
    uri: vscode.Uri;
    count: number;
    matches: {
        line: number;
        text: string;
    }[];
}

export class SearchService {
    private getDefaultExcludes(): string {
        const filesExclude = vscode.workspace.getConfiguration('files').get<Record<string, boolean>>('exclude') || {};
        const searchExclude = vscode.workspace.getConfiguration('search').get<Record<string, boolean>>('exclude') || {};

        const patterns: string[] = [];
        for (const [pattern, enabled] of Object.entries({ ...filesExclude, ...searchExclude })) {
            if (enabled) {
                patterns.push(pattern);
            }
        }

        return patterns.length > 0 ? `{${patterns.join(',')}}` : '';
    }

    async search(query: string, options?: {
        exclude?: string;
        include?: string;
        maxResults?: number;
        useDefaultExcludes?: boolean;
    }): Promise<SearchMatch[]> {
        if (!query) {
            return [];
        }

        let excludePattern = options?.exclude || undefined;

        if (options?.useDefaultExcludes) {
            const defaultExcludes = this.getDefaultExcludes();
            if (defaultExcludes) {
                excludePattern = excludePattern
                    ? `${defaultExcludes},${excludePattern}`
                    : defaultExcludes;
            }
        }

        const fileMatches = new Map<string, SearchMatch>();

        await vscode.workspace.findTextInFiles(
            { pattern: query },
            {
                exclude: excludePattern,
                include: options?.include || undefined,
                maxResults: options?.maxResults || 10000
            },
            (result) => {
                if ('ranges' in result) {
                    const uriString = result.uri.toString();

                    if (!fileMatches.has(uriString)) {
                        fileMatches.set(uriString, {
                            uri: result.uri,
                            count: 0,
                            matches: []
                        });
                    }

                    const match = fileMatches.get(uriString)!;
                    match.count += result.ranges.length;

                    for (const range of result.ranges) {
                        match.matches.push({
                            line: range.start.line + 1,
                            text: result.preview.text.trim()
                        });
                    }
                }
            }
        );

        return Array.from(fileMatches.values());
    }
}
