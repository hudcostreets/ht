export const TITLE = 'The Holland Tunnel should have a bike lane'
export const SUBTITLE = '(for 10mins per hour)'

export function Header() {
  return (
    <header>
      <h1 style={{
        margin: '0 0 5px 0',
        textAlign: 'left',
        color: 'var(--text)',
        fontSize: '1.8rem',
      }}>{TITLE}</h1>
      <h2 style={{
        margin: 0,
        fontSize: '1.2rem',
        fontWeight: 'normal',
        color: 'var(--text-secondary)',
        textAlign: 'left',
        display: 'inline-block',
        position: 'relative',
        zIndex: 10,
        backgroundColor: 'var(--bg)',
        paddingRight: '10px',
      }}>{SUBTITLE}</h2>
    </header>
  )
}
