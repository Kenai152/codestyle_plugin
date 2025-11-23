import * as vscode from 'vscode';
import { StyleValidator } from './core/StyleValidator';
import { StatusBarProvider } from './providers/StatusBarProvider';
import { CodeTransformProvider } from './providers/CodeTransformProvider';

export function activate(context: vscode.ExtensionContext) {
	console.log('Google Style Light is activated');

	// Инициализация стилей
	const styleValidator = new StyleValidator();

	// Инициализация статус-бара
	const statusBarProvider = new StatusBarProvider(styleValidator);

	// Инициализация преобразователя
	const codeTransformProvider = new CodeTransformProvider(styleValidator);

	// Команда для показа подробной информации о текущем слове
	const infoCommand = vscode.commands.registerCommand('google-style-light.showStyleInfo', () => {
		statusBarProvider.showStyleInfo();
	});

	// Команды для преобразования стилей
    const convertSnakeCommand = vscode.commands.registerCommand('google-style-light.convertToSnakeCase', () => {
        codeTransformProvider.convertSelectionToSnakeCase();
    });
    
    const convertPascalCommand = vscode.commands.registerCommand('google-style-light.convertToPascalCase', () => {
        codeTransformProvider.convertSelectionToPascalCase();
    });
    
    const convertKConstantCommand = vscode.commands.registerCommand('google-style-light.convertToKConstant', () => {
        codeTransformProvider.convertSelectionToKConstant();
    });

	// Команда для применения предлагаемого преобразования
	const applyFixCommand = vscode.commands.registerCommand('google-style-light.applyFix', () => {
        codeTransformProvider.applyFix();
    });

	context.subscriptions.push(
		infoCommand,
        convertSnakeCommand,
        convertPascalCommand,
        convertKConstantCommand,
		applyFixCommand,
        statusBarProvider
	);
}


export function deactivate() {
	console.log('Google Style Light is deactivated');
}
