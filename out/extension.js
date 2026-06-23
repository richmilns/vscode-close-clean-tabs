"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = require("vscode");
function activate(context) {
    const disposable = vscode.commands.registerCommand('closeCleanTabs.closeEditorsWithoutProblems', async () => {
        await closeEditorsWithoutProblems();
    });
    context.subscriptions.push(disposable);
}
function deactivate() {
    // no cleanup needed
}
const closeEditorsWithoutProblems = async () => {
    const config = getConfig();
    const tabsToClose = [];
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
        void vscode.window.showInformationMessage(`No clean tabs to close. Kept ${keptWithProblems} with problems. Skipped ${skippedDirty} dirty, ${skippedExcluded} excluded, ${skippedUnsupported} unsupported.`);
        return;
    }
    const closed = await vscode.window.tabGroups.close(tabsToClose, true);
    if (!closed) {
        void vscode.window.showWarningMessage('Some tabs could not be closed.');
        return;
    }
    void vscode.window.showInformationMessage(`Closed ${tabsToClose.length} clean tab${tabsToClose.length === 1 ? '' : 's'}. Kept ${keptWithProblems} with problems. Skipped ${skippedDirty} dirty, ${skippedExcluded} excluded, ${skippedUnsupported} unsupported.`);
};
const getConfig = () => {
    const config = vscode.workspace.getConfiguration('closeCleanTabs');
    return {
        includeWarnings: config.get('includeWarnings', true),
        closeDirtyFiles: config.get('closeDirtyFiles', false),
        excludedPaths: config.get('excludedPaths', ['/vendor/', '/node_modules/']),
    };
};
const getTabUri = (tab) => {
    const input = tab.input;
    if (input instanceof vscode.TabInputText) {
        return input.uri;
    }
    if (input instanceof vscode.TabInputTextDiff) {
        return input.modified;
    }
    return undefined;
};
const isExcludedPath = (filePath, excludedPaths) => {
    const normalisedPath = filePath.replaceAll('\\', '/');
    return excludedPaths.some((excludedPath) => {
        return normalisedPath.includes(excludedPath);
    });
};
//# sourceMappingURL=extension.js.map