import * as vscode from 'vscode';
import { StyleValidator } from '../core/StyleValidator';

/**
 * Провайдер для отображения информации о соответствии кода Google Style Guide 
 * в статус-баре VS Code. Автоматически проверяет идентификатор под курсором
 * и показывает его стиль именования.
 * 
 * @implements {vscode.Disposable} Для корректного освобождения ресурсов
 */
export class StatusBarProvider implements vscode.Disposable {
    private statusBarItem: vscode.StatusBarItem;
    private styleValidator: StyleValidator;
    
    /**
     * Создает новый экземпляр StatusBarProvider и инициализирует UI компоненты.
     * 
     * @param styleValidator - Валидатор стилей для проверки идентификаторов
     */
    constructor(styleValidator: StyleValidator) {
        this.styleValidator = styleValidator;
        
        // Создание элемента статус-бара в правой части с приоритетом 100
        this.statusBarItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right, 
            100
        );
        
        // Настройка начального состояния статус-бара
        this.statusBarItem.text = "Google Style";
        this.statusBarItem.tooltip = "Google Style Guide checker - автоматически проверяет идентификаторы";
        this.statusBarItem.show();
        
        // Настройка обработчиков событий для автоматической проверки
        this.setupEventListeners();
    }
    
    /**
     * Настраивает обработчики событий VS Code для автоматической проверки идентификаторов.
     * Вызывается при инициализации класса.
     * 
     * @listens vscode.window.onDidChangeTextEditorSelection - при изменении позиции курсора
     * @listens vscode.window.onDidChangeActiveTextEditor - при смене активного редактора
     */
    private setupEventListeners(): void {
        // Проверяем слово при изменении позиции курсора
        vscode.window.onDidChangeTextEditorSelection(() => {
            this.validateCurrentWord();
        });
        
        // Также проверяем при смене активного редактора
        vscode.window.onDidChangeActiveTextEditor(() => {
            this.validateCurrentWord();
        });
    }
    
    /**
     * Основной метод проверки - анализирует идентификатор под курсором 
     * и обновляет статус-бар в соответствии с результатом проверки.
     * 
     * Автоматически вызывается при событиях изменения курсора или редактора.
     * 
     * @example
     * // При курсоре на "my_variable" показывает "✓ snake_case"
     * // При курсоре на "MyVariable" показывает "❌ Invalid: MyVariable"
     */
    public validateCurrentWord(): void {
        const editor = vscode.window.activeTextEditor;
        
        // Проверяем наличие активного редактора
        if (!editor) {
            this.statusBarItem.text = "Google Style: No editor";
            return;
        }
        
        // Получаем слово под курсором
        const position = editor.selection.active;
        const wordRange = editor.document.getWordRangeAtPosition(position);
        
        // Проверяем, что курсор находится на идентификаторе
        if (!wordRange) {
            this.statusBarItem.text = "Google Style";
            this.statusBarItem.tooltip = "Google Style Guide checker";
            this.statusBarItem.backgroundColor = undefined;
            return;
        }
        
        const word = editor.document.getText(wordRange);
        const result = this.styleValidator.validateIdentifier(word);
        
        // Обновляем статус-бар с результатами проверки
        this.updateStatusBar(result, word);
    }
    
    /**
     * Обновляет отображение в статус-баре на основе результатов проверки стиля.
     * 
     * @param result - Результат проверки идентификатора от StyleValidator
     * @param word - Проверяемый идентификатор (для отображения в ошибках)
     * 
     * @example
     * // Для корректного идентификатора: зеленая иконка ✓ и название стиля
     * // Для некорректного идентификатора: красная иконка ❌ и текст "Invalid: {word}"
     */
    private updateStatusBar(result: any, word: string): void {
        if (result.isValid) {
            // Корректный стиль - показываем иконку проверки и название стиля
            this.statusBarItem.text = `$(check) ${result.expectedStyle}`;
            this.statusBarItem.tooltip = `${word}: ${result.message}`;
            this.statusBarItem.backgroundColor = undefined; // Сбрасываем цвет фона
        } else {
            // Некорректный стиль - показываем иконку ошибки и подсвечиваем красным
            this.statusBarItem.text = `$(error) Invalid: ${word}`;
            this.statusBarItem.tooltip = `${word}: ${result.message}`;
            this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
        }
    }

    /**
     * Показывает подробную информацию о стиле идентификатора под курсором
     * в виде всплывающего уведомления. Вызывается через команду плагина.
     * 
     * @example
     * // Показывает информацию о стиле, разрешенных типах и предлагаемых исправлениях
     * 
     * @command google-style-light.showStyleInfo
     */
    public showStyleInfo(): void {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showInformationMessage('Нет активного редактора');
            return;
        }
        
        const position = editor.selection.active;
        const wordRange = editor.document.getWordRangeAtPosition(position);
        
        if (!wordRange) {
            vscode.window.showInformationMessage('Поставьте курсор на идентификатор для проверки стиля');
            return;
        }
        
        const word = editor.document.getText(wordRange);
        const result = this.styleValidator.validateIdentifier(word);
        
        // Формируем подробное сообщение с markdown-разметкой
        let message = `**${word}** - ${result.isValid ? '✓ Соответствует' : '❌ Не соответствует'}\n\n`;
        message += `**Стиль:** ${result.expectedStyle}\n\n`;
        message += `**Описание:** ${result.message}\n\n`;
        
        // Добавляем информацию о разрешенных типах
        if (result.allowedTypes.length > 0) {
            message += `**Разрешено для:**\n`;
            result.allowedTypes.forEach(type => {
                message += `• ${type}\n`;
            });
        }
        
        // Добавляем предлагаемое исправление если есть
        if (result.suggestedFix) {
            message += `\n**Предлагаемое исправление:** \`${result.suggestedFix}\``;
        }
        
        // Показываем расширенную информацию во всплывающем уведомлении
        vscode.window.showInformationMessage(message);
    }
    
    /**
     * Освобождает ресурсы, связанные с элементом статус-бара.
     * Вызывается автоматически при деактивации плагина.
     * 
     * @implements vscode.Disposable
     */
    public dispose(): void {
        this.statusBarItem.dispose();
    }
}