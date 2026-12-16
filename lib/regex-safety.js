/**
 * Conservative safety check for user-supplied regular expressions.
 * JavaScript regexes cannot be interrupted once running, so reject the classic catastrophic
 * backtracking shapes (nested/alternation quantifiers, repeated unbounded dot quantifiers,
 * backreferences) before they reach the event loop or the collector.
 */
const UNSAFE_SHAPES = [
  // A quantified group whose body itself contains a quantifier, followed by another quantifier: (a+)+ / (a*)* / (a+){2,}
  /\((?:[^()\\]|\\.)*[+*](?:[^()\\]|\\.)*\)\s*[+*{]/,
  // A group with a counted/non-greedy quantifier that is itself quantified
  /\((?:[^()\\]|\\.)*\{[^}]*\}(?:[^()\\]|\\.)*\)\s*[+*{]/,
  // Quantified alternation group: (a|aa)+ / (x|y|z)*
  /\((?:[^()\\]|\\.)*\|(?:[^()\\]|\\.)*\)\s*[+*{]/,
  // Multiple unbounded dot-star/dot-plus quantifiers in the same branch (no newline)
  /\.\*[^|)]*\.\*|\.\+[^|)]*\.\*|\.\*[^|)]*\.\+|\.\+[^|)]*\.\+/,
  // Backreferences can create exponential matching
  /(^|[^\\])\\[1-9]/,
]

export function isSafeRegexPattern(pattern) {
  if (typeof pattern !== 'string' || !pattern) return false
  if (pattern.length > 500) return false
  try { new RegExp(pattern, 'i') } catch { return false }
  return !UNSAFE_SHAPES.some((re) => re.test(pattern))
}

export const UNSAFE_REGEX_ERROR = '正则过于复杂（可能存在灾难性回溯），请拆分为更简单的表达式'
