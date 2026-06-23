import * as vscode from 'vscode';

type ExtensionConfig = {
    includeWarnings: boolean;
    closeDirtyFiles: boolean;
    excludedPaths: string[];
};

export function activate(context: vscode.ExtensionContext): void {
    const disposable = vscode.commands.registerCommand(
        'closeCleanTabs.closeEditorsWithoutProblems',
        async (): Promise<void> => {
            await closeEditorsWithoutProblems();
        },
    );

    context.subscriptions.push(disposable);
}

export function deactivate(): void {
    // no cleanup needed
}

const closeEditorsWithoutProblems = async (): Promise<void> => {
    const config = getConfig();
    const tabsToClose: vscode.Tab[] = [];

    let skippedDirty = 0;
    let skippedExcluded = 0;
    let skippedUnsupported = 0;
    let keptWithProblems = 0;

    for (const group of vscode.window.tabGroups.all) {
        for (const tab of group.tabs) {
            const uri = getTabUri(tab);

            if (!uri || uri.scheme !== 'file') {
                skippedUnsupported++;
                continue;
            }

            if (!config.closeDirtyFiles && tab.isDirty) {
                skippedDirty++;
                continue;
            }

            if (isExcludedPath(uri.fsPath, config.excludedPaths)) {
                skippedExcluded++;
                continue;
            }

            const diagnostics = vscode.languages.getDiagnostics(uri);

            const hasProblems = diagnostics.some((diagnostic) => {
                if (diagnostic.severity === vscode.DiagnosticSeverity.Error) {
                    return true;
                }

                return config.includeWarnings
                    && diagnostic.severity === vscode.DiagnosticSeverity.Warning;
            });

            if (hasProblems) {
                keptWithProblems++;
                continue;
            }

            tabsToClose.push(tab);
        }
    }

    if (tabsToClose.length === 0) {
        void vscode.window.showInformationMessage(
            `No clean tabs to close. Kept ${keptWithProblems} with problems. Skipped ${skippedDirty} dirty, ${skippedExcluded} excluded, ${skippedUnsupported} unsupported.`,
        );

        return;
    }

    const closed = await vscode.window.tabGroups.close(tabsToClose, true);

    if (!closed) {
        void vscode.window.showWarningMessage('Some tabs could not be closed.');
        return;
    }

    void vscode.window.showInformationMessage(
        `Closed ${tabsToClose.length} clean tab${tabsToClose.length === 1 ? '' : 's'}. Kept ${keptWithProblems} with problems. Skipped ${skippedDirty} dirty, ${skippedExcluded} excluded, ${skippedUnsupported} unsupported.`,
    );
};

const getConfig = (): ExtensionConfig => {
    const config = vscode.workspace.getConfiguration('closeCleanTabs');

    return {
        includeWarnings: config.get<boolean>('includeWarnings', true),
        closeDirtyFiles: config.get<boolean>('closeDirtyFiles', false),
        excludedPaths: config.get<string[]>('excludedPaths', ['/vendor/', '/node_modules/']),
    };
};

const getTabUri = (tab: vscode.Tab): vscode.Uri | undefined => {
    const input = tab.input;

    if (input instanceof vscode.TabInputText) {
        return input.uri;
    }

    if (input instanceof vscode.TabInputTextDiff) {
        return input.modified;
    }

    return undefined;
};

const isExcludedPath = (filePath: string, excludedPaths: string[]): boolean => {
    const normalisedPath = filePath.replaceAll('\\', '/');

    return excludedPaths.some((excludedPath) => {
        return normalisedPath.includes(excludedPath);
    });
};
