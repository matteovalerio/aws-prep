import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import globals from "globals";
import tsParser from "@typescript-eslint/parser";
import tsPlugin from "@typescript-eslint/eslint-plugin";
import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";

export default [
  ...nextVitals,
  ...nextTs,
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "**/cdk.out/**",
      "**/.cdk.staging/**",
      "**/static/**",
      "**/docs/**",
      "**/*.config.*",
      "**/scripts/**",
      "**/*.d.ts",
    ],
  },
  // Regole per file JavaScript puri
  {
    files: ["**/*.js"],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      ecmaVersion: 2022,
      sourceType: "module"
    },
    rules: {
      ...js.configs.recommended.rules,
      // Regole per i file JavaScript
      "arrow-parens": ["warn", "as-needed"],
      "no-unused-vars": "warn",
      "no-undef": "error",
      "no-console": "off",
      "comma-dangle": ["warn", "always-multiline"],
      "object-curly-spacing": ["warn", "always"],
      "object-property-newline": ["warn", { "allowAllPropertiesOnSameLine": false }]
    }
  },
  // Regole per file TypeScript
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: "./tsconfig.json"
      },
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      ecmaVersion: 2022,
      sourceType: "module"
    },
    plugins: {
      "@typescript-eslint": tsPlugin,
      "@stylistic": stylistic
    },
    rules: {
      "arrow-parens": ["warn", "as-needed"],
      "arrow-spacing": "warn",
      "block-scoped-var": "error",
      "brace-style": ["warn", "1tbs", { allowSingleLine: true }],
      "comma-dangle": ["warn", "always-multiline"],
      complexity: ["warn", 20],
      "max-depth": ["warn", 4],
      eqeqeq: "warn",
      // GET/POST/PUT/... sono il nome imposto dalla convenzione dei route handler di Next.js
      "new-cap": ["warn", { capIsNewExceptions: ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"] }],
      "no-await-in-loop": "off",
      "no-case-declarations": "error",
      "no-console": "off",
      "no-duplicate-imports": "error",
      "no-else-return": ["error", { allowElseIf: false }],
      "no-eq-null": "error",
      "no-implicit-globals": "error",
      "no-plusplus": "error",
      "no-trailing-spaces": "warn",
      "no-use-before-define": "error",
      "no-var": "error",
      "prefer-const": "warn",
      "prefer-rest-params": "warn",
      "prefer-spread": "warn",
      "prefer-template": "warn",
      radix: "warn",
      semi: "warn",
      "no-unused-vars": "off", // Disabilitata per TS, usiamo quella di TS sotto

      // Regole di TypeScript
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_"
        }
      ],
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-return": "off",
      "@typescript-eslint/no-unsafe-member-access": "warn",

      // Regole stilistiche dal plugin @stylistic/eslint-plugin-ts
      "@stylistic/member-delimiter-style": [
        "warn",
        {
          multiline: {
            delimiter: "comma",
            requireLast: true
          },
          singleline: {
            delimiter: "comma",
            requireLast: false
          }
        }
      ],

      "@stylistic/indent": ["error", 2],

      // Regole di naming convention con @typescript-eslint
      "@typescript-eslint/naming-convention": [
        "warn",
        {
          selector: "default",
          format: ["camelCase", "PascalCase", "snake_case"],
          leadingUnderscore: "allow",
          trailingUnderscore: "allow"
        },
        {
          selector: "variable",
          format: ["camelCase", "snake_case"],
          leadingUnderscore: "forbid",
          trailingUnderscore: "forbid"
        },
        {
          selector: "variable",
          modifiers: ["const"],
          format: ["camelCase", "UPPER_CASE", "snake_case"],
          leadingUnderscore: "forbid",
          trailingUnderscore: "forbid"
        },
        // - GET/POST/PUT/...: nome imposto dalla convenzione dei route handler di Next.js
        {
          selector: "variable",
          filter: { regex: "^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$", match: true },
          format: null
        },
        {
          selector: ["enum"],
          format: ["PascalCase", "UPPER_CASE"],
          prefix: ["E"]
        },
        {
          selector: ["enumMember"],
          format: ["UPPER_CASE"]
        },
        // Eccezioni mirate, verificate contro il codice esistente:
        // - proprietà che richiedono virgolette (header HTTP, codici task AWS "1.1", ecc.)
        //   non sono identificatori e non hanno senso in camelCase
        {
          selector: "objectLiteralProperty",
          modifiers: ["requiresQuotes"],
          format: null
        },
        // - nomi di variabili d'ambiente (es. `KV_REST_API_URL`): convenzione
        //   esterna UPPER_SNAKE_CASE, non scelta dal progetto
        {
          selector: "objectLiteralProperty",
          filter: { regex: "^[A-Z][A-Z0-9_]*$", match: true },
          format: ["UPPER_CASE"]
        },
        // - una variabile destrutturata prende il nome dalla proprietà sorgente
        //   (es. `const { loaded } = useProgress()`), non è liberamente rinominabile
        {
          selector: "variable",
          modifiers: ["destructured"],
          filter: { regex: ".*", match: true },
          format: null
        },
        // - i React Context (es. `const BankContext = createContext(...)`) seguono
        //   la convenzione PascalCase della libreria, non quella dei const generici
        {
          selector: "variable",
          modifiers: ["const"],
          filter: { regex: "Context$", match: true },
          format: ["PascalCase"]
        },
        // - proprietà di tipo con prefisso a doppio underscore: convenzione di
        //   "privato" su un oggetto globale condiviso (globalThis)
        {
          selector: "typeProperty",
          filter: { regex: "^__", match: true },
          format: null
        }
      ]
    }
  }
];
