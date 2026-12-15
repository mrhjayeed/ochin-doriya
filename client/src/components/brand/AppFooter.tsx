export function AppFooter() {
  return (
    <footer className="relative z-10 border-t border-brass/15 bg-deep/75 backdrop-blur-sm py-5 px-4 text-center">
      <p className="text-xs text-slate-muted font-medium">
        © 2026 <span className="text-brass-light font-semibold">Ochin Doriya</span> · Developed by{' '}
        <a
          href="https://jayeed.dev"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sonar hover:text-brass-light underline underline-offset-4 transition-colors"
        >
          Jayeed
        </a>
      </p>
    </footer>
  );
}
