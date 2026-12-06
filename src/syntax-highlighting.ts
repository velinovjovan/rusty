const TOKEN_PATTERN =
  /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:abstract|as|assert|async|await|break|by|case|catch|class|const|continue|data|default|do|else|enum|extends|false|final|finally|for|fun|function|if|implements|import|in|interface|internal|is|let|new|null|object|open|override|package|private|protected|public|return|sealed|static|suspend|switch|this|throw|throws|true|try|typealias|typeof|val|var|void|when|while)\b|\b\d+(?:\.\d+)?\b|[{}()[\].,;:+*/%=<>!?&|-])/g;

const syntaxStyle = document.createElement("style");
syntaxStyle.textContent = `
  .ide-highlight .token-keyword { color: var(--syntax-keyword); }
  .ide-highlight .token-string { color: var(--syntax-string); }
  .ide-highlight .token-comment { color: var(--syntax-comment); font-style: italic; }
  .ide-highlight .token-number { color: var(--syntax-number); }
  .ide-highlight .token-operator { color: var(--syntax-operator); }
`;
document.head.appendChild(syntaxStyle);

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      case "'": return "&#39;";
      default: return character;
    }
  });
}

function renderCode(code: string): string {
  return code.replace(TOKEN_PATTERN, (token) => {
    let tokenClass: string;
    if (token.startsWith("//") || token.startsWith("/*")) {
      tokenClass = "token-comment";
    } else if (token.startsWith('"') || token.startsWith("'") || token.startsWith("`")) {
      tokenClass = "token-string";
    } else if (/^\d/.test(token)) {
      tokenClass = "token-number";
    } else if (/^[{}()[\].,;:+*/%=<>!?&|-]$/.test(token)) {
      tokenClass = "token-operator";
    } else {
      tokenClass = "token-keyword";
    }
    return `<span class="token-${tokenClass.slice(6)}">${escapeHtml(token)}</span>`;
  });
}

export function attachSyntaxHighlighting(
  editor: HTMLTextAreaElement,
  highlight: HTMLElement,
): void {
  const update = (): void => {
    highlight.innerHTML = `${renderCode(editor.value)}\n`;
    highlight.scrollTop = editor.scrollTop;
    highlight.scrollLeft = editor.scrollLeft;
  };
  editor.addEventListener("input", update);
  editor.addEventListener("scroll", update);
  update();
}
