import * as vscode from 'vscode';
import { StyleValidator } from '../core/StyleValidator';

/**
 * Провайдер для преобразования стилей именования в редакторе VS Code.
 * Обеспечивает функциональность для применения исправлений и конвертации
 * между различными стилями именования в соответствии с Google Style Guide.
 * 
 * Работает как с выделенным текстом, так и со словом под курсором.
 */
export class CodeTransformProvider {
    private styleValidator: StyleValidator;
    
    /**
     * Создает новый экземпляр CodeTransformProvider.
     * 
     * @param styleValidator - Валидатор стилей для проверки и преобразования идентификаторов
     */
    constructor(styleValidator: StyleValidator) {
        this.styleValidator = styleValidator;
    }

    /**
     * Применяет автоматически предлагаемое исправление для идентификатора.
     * Работает как с выделенным текстом, так и со словом под курсором.
     * Если идентификатор уже корректен, показывает соответствующее сообщение.
     * 
     * @command google-style-light.applyFix
     * 
     * @example
     * // При курсоре на "MyVariable" → исправляет на "my_variable"
     * // При выделении "MAX_SIZE" → исправляет на "kMaxSize"
     */
    public applyFix(): void {
        const editor = vscode.window.activeTextEditor;
        
        // Проверка наличия активного редактора
        if (!editor) {
            vscode.window.showWarningMessage('Нет активного редактора');
            return;
        }
        
        const selection = editor.selection;
        let targetRange: vscode.Range;
        let targetText: string;
        
        // Определяем целевой диапазон: выделение или слово под курсором
        if (!selection.isEmpty) {
            targetRange = selection;
            targetText = editor.document.getText(selection);
        } else {
            const position = editor.selection.active;
            const wordRange = editor.document.getWordRangeAtPosition(position);
            
            if (!wordRange) {
                vscode.window.showWarningMessage('Поставьте курсор на идентификатор или выделите текст');
                return;
            }
            
            targetRange = wordRange;
            targetText = editor.document.getText(wordRange);
        }
        
        // Получаем предлагаемое исправление от валидатора
        const suggestedFix = this.styleValidator.getSuggestedFix(targetText);
        
        // Если исправление не требуется (уже корректно)
        if (!suggestedFix) {
            vscode.window.showInformationMessage(`"${targetText}" уже соответствует Google Style`);
            return;
        }
        
        // Применяем исправление в документе
        editor.edit(editBuilder => {
            editBuilder.replace(targetRange, suggestedFix);
        }).then(success => {
            if (success) {
                vscode.window.showInformationMessage(`Исправлено: "${targetText}" → "${suggestedFix}"`);
            }
        });
    }
    
    /**
     * Преобразует выделенный текст в стиль snake_case.
     * Требует предварительного выделения текста в редакторе.
     * 
     * @command google-style-light.convertToSnakeCase
     * 
     * @example
     * // Выделить "MyVariable" → преобразуется в "my_variable"
     * // Выделить "kMaxSize" → преобразуется в "max_size"
     */
    public convertSelectionToSnakeCase(): void {
        this.transformSelection((text) => this.styleValidator.convertToSnakeCase(text));
    }
    
    /**
     * Преобразует выделенный текст в стиль PascalCase.
     * Требует предварительного выделения текста в редакторе.
     * 
     * @command google-style-light.convertToPascalCase
     * 
     * @example
     * // Выделить "my_variable" → преобразуется в "MyVariable"
     * // Выделить "kMaxSize" → преобразуется в "MaxSize"
     */
    public convertSelectionToPascalCase(): void {
        this.transformSelection((text) => this.styleValidator.convertToPascalCase(text));
    }
    
    /**
     * Преобразует выделенный текст в стиль kConstant.
     * Требует предварительного выделения текста в редакторе.
     * 
     * @command google-style-light.convertToKConstant
     * 
     * @example
     * // Выделить "MaxSize" → преобразуется в "kMaxSize"
     * // Выделить "my_variable" → преобразуется в "kMyVariable"
     */
    public convertSelectionToKConstant(): void {
        this.transformSelection((text) => this.styleValidator.convertToKConstant(text));
    }
    
    /**
     * Общий метод для преобразования выделенного текста с использованием
     * указанной функции преобразования.
     * 
     * @param transformFn - Функция преобразования текста
     * @throws Показывает предупреждения если нет редактора или выделения
     * 
     * @example
     * ```typescript
     * this.transformSelection((text) => text.toUpperCase());
     * ```
     */
    private transformSelection(transformFn: (text: string) => string): void {
        const editor = vscode.window.activeTextEditor;
        
        // Проверка наличия активного редактора
        if (!editor) {
            vscode.window.showWarningMessage('Нет активного редактора');
            return;
        }
        
        const selection = editor.selection;
        
        // Проверка наличия выделенного текста
        if (selection.isEmpty) {
            vscode.window.showWarningMessage('Выделите текст для преобразования');
            return;
        }
        
        const selectedText = editor.document.getText(selection);
        const transformedText = transformFn(selectedText);
        
        // Заменяем выделенный текст в документе
        editor.edit(editBuilder => {
            editBuilder.replace(selection, transformedText);
        }).then(success => {
            if (success) {
                vscode.window.showInformationMessage(`Преобразовано: "${selectedText}" → "${transformedText}"`);
            } else {
                vscode.window.showErrorMessage('Не удалось преобразовать текст');
            }
        });
    }
    
    /**
     * Преобразует слово под курсором в стиль snake_case.
     * Не требует выделения текста - работает с текущей позицией курсора.
     * 
     * @example
     * // Курсор на "MyVariable" → преобразуется в "my_variable"
     * // Курсор на "kMaxSize" → преобразуется в "max_size"
     */
    public convertCurrentWordToSnakeCase(): void {
        this.transformCurrentWord((text) => this.styleValidator.convertToSnakeCase(text));
    }
    
    /**
     * Общий метод для преобразования слова под курсором с использованием
     * указанной функции преобразования.
     * 
     * @param transformFn - Функция преобразования текста
     * @throws Показывает предупреждения если нет редактора или слова под курсором
     * 
     * @example
     * ```typescript
     * this.transformCurrentWord((text) => text.toLowerCase());
     * ```
     */
    private transformCurrentWord(transformFn: (text: string) => string): void {
        const editor = vscode.window.activeTextEditor;
        
        // Проверка наличия активного редактора
        if (!editor) {
            vscode.window.showWarningMessage('Нет активного редактора');
            return;
        }
        
        const position = editor.selection.active;
        const wordRange = editor.document.getWordRangeAtPosition(position);
        
        // Проверка что курсор находится на идентификаторе
        if (!wordRange) {
            vscode.window.showWarningMessage('Поставьте курсор на идентификатор для преобразования');
            return;
        }
        
        const word = editor.document.getText(wordRange);
        const transformedWord = transformFn(word);
        
        // Заменяем слово под курсором в документе
        editor.edit(editBuilder => {
            editBuilder.replace(wordRange, transformedWord);
        }).then(success => {
            if (success) {
                vscode.window.showInformationMessage(`Преобразовано: "${word}" → "${transformedWord}"`);
            } else {
                vscode.window.showErrorMessage('Не удалось преобразовать слово');
            }
        });
    }
}