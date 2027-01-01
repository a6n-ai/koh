// The footer the landing and docs share. Its styles are in landing.css, under .land .take.
export function SiteFooter({ art }: { art?: string }) {
  return (
    <footer>
      <nav aria-label="Footer">
        <div>
          <h3>Make</h3>
          <a href="/create">Editor</a>
          <a href="/#styles">Styles</a>
        </div>
        <div>
          <h3>Build</h3>
          <a href="/docs">Docs</a>
          <a href="/llms.txt">llms.txt</a>
        </div>
        <div>
          <h3>Open</h3>
          <a href="https://github.com/a6n-ai/koh">Source on GitHub</a>
          <a href="https://github.com/a6n-ai/koh/blob/main/LICENSE">AGPL-3.0</a>
        </div>
        <div>
          <h3>Company</h3>
          <a href="https://a6n.ai">Made by a6n</a>
        </div>
      </nav>
      <div className="sign">
        <span aria-hidden="true">koh</span>
        {art && <img src={art} alt="" />}
      </div>
    </footer>
  );
}
