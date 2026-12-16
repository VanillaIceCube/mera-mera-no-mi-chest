import { Paper } from '@mui/material';
import ExtensionOutlined from '@mui/icons-material/ExtensionOutlined';

export default function GalleyPage({
  children,
  title,
  brandAs: Brand = 'h1',
  centered = false,
  gestureRef,
  refreshIndicator,
}) {
  return (
    <main
      className={centered ? 'galley-page galley-page-centered' : 'galley-page'}
      ref={gestureRef}
    >
      <Paper elevation={3} className="galley-paper">
        {refreshIndicator}
        {title ? (
          <h1 className="galley-heading">
            <ExtensionOutlined />
            {title}
          </h1>
        ) : (
          <Brand className="galley-brand">
            Sabo’s <em>Galley</em>
            <svg aria-hidden="true" viewBox="0 0 36 26" fill="none">
              <path d="M17 3v14H6Q13 12 17 3Z" fill="currentColor" />
              <path d="M20 2q2 8 10 15H20Z" fill="var(--brass)" />
              <path d="M3 19h30l-5 5H9Z" fill="var(--surface-text)" />
            </svg>
          </Brand>
        )}
        {children}
      </Paper>
    </main>
  );
}
