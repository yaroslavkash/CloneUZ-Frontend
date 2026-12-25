export const DOCUMENT_TYPES = [
    "ID-картка",
    "Паспорт громадянина України",
    "Закордонний паспорт",
    "Свідоцтво про народження",
    "Водійське посвідчення",
] as const;

export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export type DocumentRule = {
    placeholder: string;
    hint: string;
    minLength: number;
    maxLength: number;
    inputMode: "numeric" | "text";
    normalize: (value: string) => string;
    validate: (value: string) => string;
};

export const DOCUMENT_RULES: Record<DocumentType, DocumentRule> = {
    "ID-картка": {
        placeholder: "000024821",
        hint: "Рівно 9 цифр без пробілів",
        minLength: 9,
        maxLength: 9,
        inputMode: "numeric",
        normalize: (value) => value.replace(/\D/g, "").slice(0, 9),
        validate: (value) =>
            /^\d{9}$/.test(value)
                ? ""
                : "Номер ID-картки має містити рівно 9 цифр.",
    },
    "Паспорт громадянина України": {
        placeholder: "АА123456",
        hint: "2 українські літери та 6 цифр (8 символів)",
        minLength: 8,
        maxLength: 8,
        inputMode: "text",
        normalize: (value) =>
            value
                .toUpperCase()
                .replace(/[^А-ЩЬЮЯҐЄІЇ0-9]/g, "")
                .slice(0, 8),
        validate: (value) =>
            /^[А-ЩЬЮЯҐЄІЇ]{2}\d{6}$/.test(value)
                ? ""
                : "Формат: 2 українські літери та 6 цифр (наприклад, АА123456).",
    },
    "Закордонний паспорт": {
        placeholder: "FA123456",
        hint: "2 латинські літери та 6 цифр (8 символів)",
        minLength: 8,
        maxLength: 8,
        inputMode: "text",
        normalize: (value) =>
            value
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, "")
                .slice(0, 8),
        validate: (value) =>
            /^[A-Z]{2}\d{6}$/.test(value)
                ? ""
                : "Формат: 2 латинські літери та 6 цифр (наприклад, FA123456).",
    },
    "Свідоцтво про народження": {
        placeholder: "І-БК123456",
        hint: "Римська цифра, дефіс, 2 українські літери та 6 цифр",
        minLength: 9,
        maxLength: 12,
        inputMode: "text",
        normalize: (value) =>
            value
                .toUpperCase()
                .replace(/\s+/g, "")
                .replace(/[^А-ЩЬЮЯҐЄІЇIVX0-9-]/g, "")
                .slice(0, 12),
        validate: (value) =>
            /^[IІVX1]{1,3}-?[А-ЩЬЮЯҐЄІЇ]{2}\d{6}$/.test(value)
                ? ""
                : "Формат: І-БК123456 (римська цифра, дефіс, 2 літери та 6 цифр).",
    },
    "Водійське посвідчення": {
        placeholder: "ВХТ123456",
        hint: "3 літери серії та 6 цифр (9 символів)",
        minLength: 9,
        maxLength: 9,
        inputMode: "text",
        normalize: (value) =>
            value
                .toUpperCase()
                .replace(/[^А-ЩЬЮЯҐЄІЇA-Z0-9]/g, "")
                .slice(0, 9),
        validate: (value) =>
            /^[А-ЩЬЮЯҐЄІЇA-Z]{3}\d{6}$/.test(value)
                ? ""
                : "Формат: 3 літери та 6 цифр (наприклад, ВХТ123456).",
    },
};

export const isDocumentType = (value: unknown): value is DocumentType =>
    typeof value === "string" &&
    DOCUMENT_TYPES.includes(value as DocumentType);

export const resolveSavedDocument = (
    rawDocument?: string
): { documentType?: DocumentType; documentNumber?: string } => {
    const raw = rawDocument?.trim();
    if (!raw || /[•*]/.test(raw)) {
        return {};
    }

    const lower = raw.toLowerCase();
    let hintedType: DocumentType | undefined;

    if (/(id[\s-]?карт|id[\s-]?card|\bid\b)/i.test(lower)) {
        hintedType = "ID-картка";
    } else if (lower.includes("закордон")) {
        hintedType = "Закордонний паспорт";
    } else if (lower.includes("свідоцтв")) {
        hintedType = "Свідоцтво про народження";
    } else if (lower.includes("водій")) {
        hintedType = "Водійське посвідчення";
    } else if (lower.includes("паспорт")) {
        hintedType = "Паспорт громадянина України";
    }

    const cleanedRaw = raw
        .replace(
            /id[\s-]?картка|id[\s-]?card|паспорт громадянина україни|закордонний паспорт|паспорт|свідоцтво про народження|водійське посвідчення/gi,
            ""
        )
        .replace(/^[\s·№:,–—-]+/, "")
        .replace(/\s+/g, "")
        .toUpperCase();

    if (hintedType) {
        const normalized = DOCUMENT_RULES[hintedType].normalize(cleanedRaw);
        if (normalized) {
            return { documentType: hintedType, documentNumber: normalized };
        }
    }

    const orderedTypes: DocumentType[] = cleanedRaw.includes("-")
        ? [
            "Свідоцтво про народження",
            "ID-картка",
            "Паспорт громадянина України",
            "Закордонний паспорт",
            "Водійське посвідчення",
        ]
        : [
            "ID-картка",
            "Паспорт громадянина України",
            "Закордонний паспорт",
            "Водійське посвідчення",
            "Свідоцтво про народження",
        ];

    for (const type of orderedTypes) {
        const normalized = DOCUMENT_RULES[type].normalize(cleanedRaw);
        if (!DOCUMENT_RULES[type].validate(normalized)) {
            return { documentType: type, documentNumber: normalized };
        }
    }

    return {};
};