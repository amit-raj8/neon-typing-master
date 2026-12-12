import type { DevLanguage, DifficultyLevel } from '../types';

export interface CodeSnippet {
  id: string;
  language: DevLanguage;
  difficulty: DifficultyLevel;
  title: string;
  code: string;
}

export const DEV_LANGUAGES: Array<{ id: DevLanguage; label: string; ext: string }> = [
  { id: 'typescript', label: 'TypeScript', ext: '.ts' },
  { id: 'javascript', label: 'JavaScript', ext: '.js' },
  { id: 'python', label: 'Python', ext: '.py' },
  { id: 'java', label: 'Java', ext: '.java' },
  { id: 'c', label: 'C', ext: '.c' },
  { id: 'cpp', label: 'C++', ext: '.cpp' },
  { id: 'sql', label: 'SQL', ext: '.sql' },
  { id: 'html', label: 'HTML', ext: '.html' },
  { id: 'css', label: 'CSS', ext: '.css' },
];

export const CODE_SNIPPETS: CodeSnippet[] = [
  // TypeScript
  {
    id: 'ts-easy',
    language: 'typescript',
    difficulty: 'easy',
    title: 'Typed Greeting',
    code: `function greet(name: string): string {\n  return \`Hello, \${name}!\`;\n}`,
  },
  {
    id: 'ts-med',
    language: 'typescript',
    difficulty: 'medium',
    title: 'Generic Clamp Helper',
    code: `interface Bounds {\n  min: number;\n  max: number;\n}\n\nexport const clamp = (val: number, b: Bounds): number => {\n  return Math.min(b.max, Math.max(b.min, val));\n};`,
  },
  {
    id: 'ts-hard',
    language: 'typescript',
    difficulty: 'hard',
    title: 'Async Retry Utility',
    code: `export async function retry<T>(fn: () => Promise<T>, tries = 3): Promise<T> {\n  try {\n    return await fn();\n  } catch (err) {\n    if (tries <= 1) throw err;\n    return retry(fn, tries - 1);\n  }\n}`,
  },
  // JavaScript
  {
    id: 'js-easy',
    language: 'javascript',
    difficulty: 'easy',
    title: 'Array Double',
    code: `const nums = [1, 2, 3, 4];\nconst doubled = nums.map((n) => n * 2);\nconsole.log(doubled);`,
  },
  {
    id: 'js-med',
    language: 'javascript',
    difficulty: 'medium',
    title: 'Debounce Hook',
    code: `function debounce(fn, delay = 200) {\n  let timer = null;\n  return (...args) => {\n    clearTimeout(timer);\n    timer = setTimeout(() => fn(...args), delay);\n  };\n}`,
  },
  {
    id: 'js-hard',
    language: 'javascript',
    difficulty: 'hard',
    title: 'Group By Helper',
    code: `const groupBy = (items, key) =>\n  items.reduce((acc, item) => {\n    const group = item[key];\n    acc[group] = acc[group] || [];\n    acc[group].push(item);\n    return acc;\n  }, {});`,
  },
  // Python
  {
    id: 'py-easy',
    language: 'python',
    difficulty: 'easy',
    title: 'List Comprehension',
    code: `scores = [12, 45, 78, 91, 34]\nhigh = [s for s in scores if s >= 50]\nprint(high)`,
  },
  {
    id: 'py-med',
    language: 'python',
    difficulty: 'medium',
    title: 'Fibonacci Generator',
    code: `def fibonacci(limit: int):\n    a, b = 0, 1\n    while a < limit:\n        yield a\n        a, b = b, a + b`,
  },
  {
    id: 'py-hard',
    language: 'python',
    difficulty: 'hard',
    title: 'Word Frequency Counter',
    code: `from collections import Counter\n\ndef top_words(text: str, n: int = 5):\n    tokens = text.lower().split()\n    return Counter(tokens).most_common(n)`,
  },
  // Java
  {
    id: 'java-easy',
    language: 'java',
    difficulty: 'easy',
    title: 'Main Entry',
    code: `public class Main {\n  public static void main(String[] args) {\n    System.out.println("SyntaxX Ready");\n  }\n}`,
  },
  {
    id: 'java-med',
    language: 'java',
    difficulty: 'medium',
    title: 'Stream Filter',
    code: `List<String> out = words.stream()\n  .filter(w -> w.length() > 4)\n  .map(String::toUpperCase)\n  .toList();`,
  },
  // C
  {
    id: 'c-easy',
    language: 'c',
    difficulty: 'easy',
    title: 'Sum Loop',
    code: `int sum(const int *arr, int len) {\n  int total = 0;\n  for (int i = 0; i < len; i++) {\n    total += arr[i];\n  }\n  return total;\n}`,
  },
  {
    id: 'c-med',
    language: 'c',
    difficulty: 'medium',
    title: 'Pointer Swap',
    code: `void swap(int *a, int *b) {\n  int tmp = *a;\n  *a = *b;\n  *b = tmp;\n}`,
  },
  // C++
  {
    id: 'cpp-easy',
    language: 'cpp',
    difficulty: 'easy',
    title: 'Vector Range Loop',
    code: `std::vector<int> values = {2, 4, 6, 8};\nfor (int v : values) {\n  std::cout << v * v << " ";\n}`,
  },
  {
    id: 'cpp-med',
    language: 'cpp',
    difficulty: 'medium',
    title: 'Template Max',
    code: `template <typename T>\nT pick_max(const T& a, const T& b) {\n  return (a > b) ? a : b;\n}`,
  },
  // SQL
  {
    id: 'sql-easy',
    language: 'sql',
    difficulty: 'easy',
    title: 'Top Scores Query',
    code: `SELECT player, wpm, accuracy\nFROM sessions\nWHERE accuracy >= 95\nORDER BY wpm DESC\nLIMIT 10;`,
  },
  {
    id: 'sql-med',
    language: 'sql',
    difficulty: 'medium',
    title: 'Aggregate Mode Stats',
    code: `SELECT mode, COUNT(*) AS runs, AVG(wpm) AS avg_wpm\nFROM typing_results\nGROUP BY mode\nHAVING COUNT(*) > 3;`,
  },
  // HTML
  {
    id: 'html-easy',
    language: 'html',
    difficulty: 'easy',
    title: 'Hero Section',
    code: `<section class="hero">\n  <h1>SyntaxX</h1>\n  <p>Type. Destroy. Repeat.</p>\n  <button type="button">Start</button>\n</section>`,
  },
  // CSS
  {
    id: 'css-easy',
    language: 'css',
    difficulty: 'easy',
    title: 'Glass Card',
    code: `.glass-card {\n  background: rgba(16, 18, 25, 0.78);\n  backdrop-filter: blur(16px);\n  border: 1px solid rgba(0, 229, 255, 0.28);\n  border-radius: 16px;\n}`,
  },
];

export function getSnippet(language: DevLanguage, difficulty: DifficultyLevel): CodeSnippet {
  const exact = CODE_SNIPPETS.filter(
    (s) => s.language === language && s.difficulty === difficulty
  );
  if (exact.length > 0) return exact[0];
  const sameLang = CODE_SNIPPETS.filter((s) => s.language === language);
  if (sameLang.length > 0) return sameLang[0];
  return CODE_SNIPPETS[0];
}
