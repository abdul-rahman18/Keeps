import js from '@eslint/js';
import tseslint from 'typescript-eslint';
export default tseslint.config({ignores:['dist/**','node_modules/**']},js.configs.recommended,...tseslint.configs.recommended,{files:['**/*.{ts,tsx}'],languageOptions:{globals:{window:'readonly',document:'readonly',navigator:'readonly',localStorage:'readonly',crypto:'readonly',URL:'readonly',Blob:'readonly',File:'readonly',Worker:'readonly',self:'readonly',confirm:'readonly',prompt:'readonly',setTimeout:'readonly',clearTimeout:'readonly',ResizeObserver:'readonly',TextDecoder:'readonly'}}});
