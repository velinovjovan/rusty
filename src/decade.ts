const segments = window.location.pathname.split("/").filter((s) => s.length > 0);
const era = segments[0] ?? "";

document.title = era;

const style = document.createElement("style");
style.textContent = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    min-height: 100vh;
    background: #0d1b2a;
    color: #fff;
    font-family: system-ui, 'Segoe UI', sans-serif;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 32px;
  }
  h1 {
    font-size: clamp(5rem, 20vw, 14rem);
    font-weight: 900;
    letter-spacing: -0.02em;
    line-height: 1;
    color: #fff;
    text-shadow:
      0 0 40px rgba(74, 158, 255, 0.7),
      0 0 120px rgba(74, 158, 255, 0.3);
  }
  .back {
    color: #4a9eff;
    text-decoration: none;
    font-size: 1.1rem;
    font-weight: 500;
    opacity: 0.75;
    transition: opacity 0.2s;
    letter-spacing: 0.03em;
  }
  .back:hover { opacity: 1; }
`;
document.head.appendChild(style);

document.body.innerHTML = `
  <h1>${era}</h1>
  <a class="back" href="../">← Back to map</a>
`;
