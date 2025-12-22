/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

declare module 'vscode' {

  export interface TextSearchQuery {
    pattern: string;
    isRegExp?: boolean;
    isCaseSensitive?: boolean;
    isWordMatch?: boolean;
  }

  export interface TextSearchPreviewOptions {
    matchLines: number;
    charsPerLine: number;
  }

  export interface TextSearchOptions {
    folder?: Uri;
    include?: GlobPattern;
    exclude?: GlobPattern;
    maxResults?: number;
    previewOptions?: TextSearchPreviewOptions;
    beforeContext?: number;
    afterContext?: number;
  }

  export interface TextSearchMatch {
    uri: Uri;
    ranges: Range[];
    preview: {
      text: string;
      matches: Range[];
    };
  }

  export interface TextSearchContext {
    uri: Uri;
    text: string;
    lineNumber: number;
  }

  export type TextSearchResult = TextSearchMatch | TextSearchContext;

  export interface TextSearchComplete {
    limitHit?: boolean;
  }

  export namespace workspace {
    export function findTextInFiles(
      query: TextSearchQuery,
      options: TextSearchOptions,
      callback: (result: TextSearchResult) => void,
      token?: CancellationToken
    ): Thenable<TextSearchComplete>;
  }
}
