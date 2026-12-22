// A deliberately small syntax highlighter: comments, strings, numbers and
// common keywords. It only labels slices of the source, so the tokens always
// join back to exactly the original text. An unknown language stays plain.

const KEYWORDS = new Set(
  (
    'abstract as async await break case catch class const continue def default defer del do elif else enum except export ' +
    'extends false False final finally fn for from func function go if impl implements import in interface is lambda let ' +
    'loop match mod mut new nil None null of package pass private protected pub public raise return self static struct ' +
    'super switch this throw trait true True try type typeof undefined use var void where while with yield ' +
    'SELECT FROM WHERE JOIN ON GROUP BY ORDER INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE AND OR NOT AS LIMIT'
  ).split(' '),
)

const C_LIKE = ['js', 'jsx', 'javascript', 'ts', 'tsx', 'typescript', 'java', 'c', 'cpp', 'c++', 'csharp', 'cs', 'go', 'rust', 'rs', 'kotlin', 'swift', 'php', 'scala', 'dart']
const HASH_COMMENTS = ['python', 'py', 'bash', 'sh', 'shell', 'ruby', 'rb', 'yaml', 'yml', 'toml']
const SCRIPTING = ['js', 'jsx', 'javascript', 'ts', 'tsx', 'typescript', 'php', 'dart', ...HASH_COMMENTS]

function commentPattern(language) {
  if (C_LIKE.includes(language)) return String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`
  if (HASH_COMMENTS.includes(language)) return String.raw`(?<=^|\s)#[^\n]*`
  if (language === 'sql') return String.raw`--[^\n]*`
  return null
}

export function highlight(code, language) {
  const name = String(language || '').toLowerCase()
  const comment = commentPattern(name)
  if (!comment) return [{ type: 'plain', text: code }]

  // Outside scripting languages a single quote is a character literal or a
  // Rust lifetime ('a), so only a one-character literal counts as a string.
  const single = SCRIPTING.includes(name) || name === 'sql' ? String.raw`'(?:\\.|[^'\\\n])*'` : String.raw`'(?:\\.|[^'\\\n])'`
  const string = String.raw`"(?:\\.|[^"\\\n])*"|${single}|\x60(?:\\.|[^\x60\\])*\x60`
  const pattern = new RegExp(
    String.raw`(?<comment>${comment})|(?<string>${string})|(?<number>\b\d+(?:\.\d+)?\b)|(?<word>[A-Za-z_]\w*)`,
    'g',
  )

  const tokens = []
  let plainFrom = 0
  for (const match of code.matchAll(pattern)) {
    const [type] = Object.entries(match.groups).find(([, value]) => value !== undefined)
    if (type === 'word' && !KEYWORDS.has(match[0])) continue
    if (match.index > plainFrom) tokens.push({ type: 'plain', text: code.slice(plainFrom, match.index) })
    tokens.push({ type: type === 'word' ? 'keyword' : type, text: match[0] })
    plainFrom = match.index + match[0].length
  }
  if (plainFrom < code.length) tokens.push({ type: 'plain', text: code.slice(plainFrom) })
  return tokens
}
