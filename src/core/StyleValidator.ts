import { Interface } from "readline";

/**
 * Результат проверки идентификатора на соответствие Google Style Guide.
 * Содержит информацию о валидности, рекомендуемом стиле и возможных исправлениях.
 */
export interface ValidationResult {
    /** Флаг, указывающий соответствует ли идентификатор стандартам */
    isValid: boolean;
    /** Сообщение для пользователя с описанием результата проверки */
    message: string;
    /** Ожидаемый стиль именования для данного типа идентификатора */
    expectedStyle: string;
    /** Список типов идентификаторов, для которых разрешен данный стиль */
    allowedTypes: string[];
    /** Предлагаемое исправление для некорректного идентификатора (опционально) */
    suggestedFix?: string;
}

/**
 * Основной класс для проверки и преобразования стилей именования в соответствии
 * с Google Style Guide. Реализует логику валидации и конвертации между стилями.
 * 
 * Поддерживаемые стили:
 * - snake_case: для переменных (my_variable)
 * - PascalCase: для типов, классов, функций (MyClass, CalculateTotal)  
 * - kConstant: для констант и элементов перечислений (kMaxSize, kRedColor)
 */
export class StyleValidator {

    /**
     * Проверяет идентификатор на соответствие Google Style Guide и возвращает
     * детализированный результат проверки.
     * 
     * @param identifier - Проверяемый идентификатор (имя переменной, функции, класса и т.д.)
     * @returns Объект ValidationResult с результатами проверки
     * 
     * @example
     * ```typescript
     * const result = validator.validateIdentifier("my_variable");
     * // result: { isValid: true, expectedStyle: "snake_case", ... }
     * ```
     */
    public validateIdentifier(identifier: string): ValidationResult {
        // Удаление лишних пробелов
        const cleanIdentifier = identifier.trim();

        // Проверка на пустой идентификатор
        if (cleanIdentifier.length == 0) {
            return {
                isValid: true,
                message: 'Empty identifier',
                expectedStyle: 'n/a',
                allowedTypes: []
            };
        }

        // Проверка констант (kConstant) - самый специфичный стиль, проверяем первым
        if (this.isKConstant(cleanIdentifier)) {
            return {
                isValid: true,
                message: '✓ kConstant - для констант и элементов перечислений',
                expectedStyle: 'kConstant',
                allowedTypes: ['Константы', 'Элементы enum']
            };
        }

        // Проверка PascalCase - для типов, классов, функций
        if (this.isPascalCase(cleanIdentifier)) {
            return {
                isValid: true,
                message: '✓ PascalCase - для типов, классов, структур, enum и функций',
                expectedStyle: 'PascalCase',
                allowedTypes: ['Функции', 'Методы', 'Классы', 'Структуры', 'Перечисления (enum)']
            };
        }

        // Проверка snake_case - только для переменных
        if (this.isSnakeCase(cleanIdentifier)) {
            return {
                isValid: true,
                message: '✓ snake_case - только для переменных',
                expectedStyle: 'snake_case',
                allowedTypes: ['Переменные']
            };
        }

        // Если ни один стиль не подошел - идентификатор некорректен
        return {
            isValid: false,
            message: '❌ Не соответствует стандартам Google Style',
            expectedStyle: 'snake_case/PascalCase/kConstant',
            allowedTypes: [],
            suggestedFix: this.suggestFix(cleanIdentifier)
        };
    }

    /**
     * Проверяет, соответствует ли текст стилю snake_case.
     * Snake_case: только строчные буквы, цифры и подчеркивания, не может начинаться с цифры.
     * 
     * @param text - Проверяемый текст
     * @returns true если текст соответствует snake_case
     * 
     * @example
     * ```typescript
     * isSnakeCase("my_variable") // true
     * isSnakeCase("MyVariable")  // false
     * isSnakeCase("myVariable")  // false
     * ```
     */
    private isSnakeCase(text: string): boolean {
        return /^[a-z][a-z0-9_]*$/.test(text) && !/^[a-z]+_$/.test(text);
    }

    /**
     * Проверяет, соответствует ли текст стилю PascalCase.
     * PascalCase: первая буква заглавная, остальные могут быть заглавными или строчными,
     * без подчеркиваний, не может начинаться с цифры.
     * 
     * @param text - Проверяемый текст
     * @returns true если текст соответствует PascalCase
     * 
     * @example
     * ```typescript
     * isPascalCase("MyClass")     // true
     * isPascalCase("CalculateTotal") // true
     * isPascalCase("myClass")     // false
     * isPascalCase("My_Class")    // false
     * ```
     */
    private isPascalCase(text: string): boolean {
        return /^[A-Z][a-zA-Z0-9]*$/.test(text) && !/_/.test(text);
    }

    /**
     * Проверяет, соответствует ли текст стилю kConstant.
     * kConstant: начинается с 'k', за которым следует PascalCase.
     * 
     * @param text - Проверяемый текст
     * @returns true если текст соответствует kConstant
     * 
     * @example
     * ```typescript
     * isKConstant("kMaxSize")     // true
     * isKConstant("kDefaultPort") // true
     * isKConstant("KMaxSize")     // false (K заглавная)
     * isKConstant("max_size")     // false
     * ```
     */
    private isKConstant(text: string): boolean {
        return /^k[A-Z][a-zA-Z0-9]*$/.test(text);
    }

    /**
     * Генерирует предлагаемое исправление для некорректного идентификатора.
     * Использует эвристические правила для определения наиболее вероятного
     * правильного стиля именования.
     * 
     * @param identifier - Некорректный идентификатор
     * @returns Предлагаемое исправление в правильном стиле
     * 
     * @example
     * ```typescript
     * suggestFix("My_Variable")    // "my_variable"
     * suggestFix("myVariable")    // "my_variable" 
     * suggestFix("MAX_SIZE")      // "max_size"
     * ```
     */
    private suggestFix(identifier: string): string {
        // Если есть подчеркивания и заглавные - вероятно неправильный snake_case
        if (/_/.test(identifier) && /[A-Z]/.test(identifier)) {
            return identifier.toLowerCase();
        }
        
        // Если camelCase (начинается с маленькой, но есть заглавные внутри)
        if (/^[a-z]/.test(identifier) && /[A-Z]/.test(identifier)) {
            // Преобразуем camelCase в snake_case
            return this.pascalToSnakeCase(identifier);
        }

        // Если PascalCase
        if (/^[A-Z]/.test(identifier) && !/_/.test(identifier)) {
            return this.pascalToSnakeCase(identifier);
        }
        
        // Если все заглавные с подчеркиваниями (макросы) - предлагаем kConstant
        if (/^[A-Z][A-Z0-9_]*$/.test(identifier)) {
            const withoutUnderscores = identifier.replace(/_/g, '');
            return 'k' + withoutUnderscores.charAt(0) + withoutUnderscores.slice(1).toLowerCase();
        }
        
        // По умолчанию предлагаем snake_case
        return this.improvedToSnakeCase(identifier);
    }

    /**
     * Возвращает предлагаемое исправление для идентификатора, если оно необходимо.
     * Если идентификатор уже корректен, возвращает null.
     * 
     * @param identifier - Проверяемый идентификатор
     * @returns Предлагаемое исправление или null если исправление не требуется
     * 
     * @example
     * ```typescript
     * getSuggestedFix("my_variable") // null (уже корректно)
     * getSuggestedFix("My_Variable")  // "my_variable"
     * ```
     */
    public getSuggestedFix(identifier: string): string | null {
        const cleanIdentifier = identifier.trim();
        
        if (cleanIdentifier.length === 0) {
            return null;
        }
        
        // Если идентификатор уже корректен, не предлагаем исправление
        if (this.validateIdentifier(cleanIdentifier).isValid) {
            return null;
        }
        
        return this.suggestFix(cleanIdentifier);
    }

    /**
     * Преобразует текст в стиль snake_case.
     * 
     * @param text - Исходный текст для преобразования
     * @returns Текст в стиле snake_case
     * 
     * @example
     * ```typescript
     * convertToSnakeCase("MyVariable")  // "my_variable"
     * convertToSnakeCase("kMaxSize")    // "max_size"
     * convertToSnakeCase("my_variable") // "my_variable" (без изменений)
     * ```
     */
    public convertToSnakeCase(text: string): string {
        if (this.isSnakeCase(text)) {
            return text; // Уже snake_case
        }
        
        // Убираем префикс 'k' для констант
        if (this.isKConstant(text)) {
            const withoutK = text.substring(1);
            return this.pascalToSnakeCase(withoutK);
        }
        
        // Преобразуем PascalCase в snake_case
        if (this.isPascalCase(text)) {
            return this.pascalToSnakeCase(text);
        }
        
        // Для непонятных случаев используем общий алгоритм
        return this.improvedToSnakeCase(text);
    }
    
    /**
     * Преобразует текст в стиль PascalCase.
     * 
     * @param text - Исходный текст для преобразования
     * @returns Текст в стиле PascalCase
     * 
     * @example
     * ```typescript
     * convertToPascalCase("my_variable") // "MyVariable"
     * convertToPascalCase("kMaxSize")    // "MaxSize"
     * convertToPascalCase("MyClass")     // "MyClass" (без изменений)
     * ```
     */
    public convertToPascalCase(text: string): string {
        if (this.isPascalCase(text)) {
            return text; // Уже PascalCase
        }
        
        // snake_case to PascalCase
        if (this.isSnakeCase(text)) {
            return text.split('_')
                .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                .join('');
        }
        
        // kConstant to PascalCase (убираем k)
        if (this.isKConstant(text)) {
            return text.substring(1);
        }
                
        return text; // Не можем преобразовать
    }
    
    /**
     * Преобразует текст в стиль kConstant.
     * 
     * @param text - Исходный текст для преобразования
     * @returns Текст в стиле kConstant
     * 
     * @example
     * ```typescript
     * convertToKConstant("MaxSize")     // "kMaxSize"
     * convertToKConstant("my_variable") // "kMyVariable"
     * convertToKConstant("kMaxSize")    // "kMaxSize" (без изменений)
     * ```
     */
    public convertToKConstant(text: string): string {
        if (this.isKConstant(text)) {
            return text; // Уже kConstant
        }
        
        // PascalCase to kConstant
        if (this.isPascalCase(text)) {
            return 'k' + text;
        }
        
        // snake_case to kConstant
        if (this.isSnakeCase(text)) {
            const pascalCase = this.convertToPascalCase(text);
            return 'k' + pascalCase;
        }
        
        return text; // Не можем преобразовать
    }
    
    /**
     * Преобразует текст из PascalCase/camelCase в snake_case.
     * 
     * @param text - Текст в PascalCase или camelCase
     * @returns Текст в snake_case
     * 
     * @example
     * ```typescript
     * pascalToSnakeCase("MyVariable") // "my_variable"
     * pascalToSnakeCase("XMLParser")  // "x_m_l_parser"
     * ```
     */
    private pascalToSnakeCase(text: string): string {
        return text
            .replace(/([A-Z])/g, '_$1')
            .toLowerCase()
            .replace(/^_/, ''); // Убираем начальное подчеркивание
    }
    
    /**
     * Улучшенный алгоритм преобразования в snake_case для сложных случаев.
     * Обрабатывает смешанные стили и идентификаторы с существующими подчеркиваниями.
     * 
     * @param text - Исходный текст для преобразования
     * @returns Текст в snake_case
     * 
     * @example
     * ```typescript
     * improvedToSnakeCase("My_variable") // "my_variable"
     * improvedToSnakeCase("myVariable")  // "my_variable"
     * improvedToSnakeCase("MY_VAR")      // "my_var"
     * ```
     */
    private improvedToSnakeCase(text: string): string {
        // Если текст уже содержит подчеркивания
        if (text.includes('_')) {
            // Разбиваем по подчеркиваниям, приводим к нижнему регистру и собираем обратно
            const parts = text.split('_')
                .map(part => part.toLowerCase())
                .filter(part => part.length > 0); // Убираем пустые части
            
            const result = parts.join('_');
            return result;
        }
        
        // Если нет подчеркиваний, но есть заглавные буквы - преобразуем как PascalCase
        if (/[A-Z]/.test(text)) {
            const result = this.pascalToSnakeCase(text);
            return result;
        }
        
        // Если все буквы маленькие и нет подчеркиваний - уже snake_case
        return text.toLowerCase();
    }
}