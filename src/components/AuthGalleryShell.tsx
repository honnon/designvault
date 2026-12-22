import type { ReactNode } from 'react';
import Header from './Header';
import styles from './AuthGallery.module.css';

export default function AuthGalleryShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className={`${styles.page} min-h-screen text-white`}>
      <Header variant="auth" />
      <div className={styles.spread}>
        <aside className={styles.gallery} aria-labelledby="library-title">
          <div className={styles.starlight} aria-hidden="true">
            {Array.from({ length: 7 }, (_, index) => <i key={index} className={styles.comet} />)}
          </div>
          <div className={styles.orbit} aria-hidden="true" />
          <h2 id="library-title">Thư viện<br /><span>thiết kế số.</span></h2>
          <div className={styles.stack} aria-hidden="true">
            <div className={styles.paper} />
            <div className={styles.icons} />
            <div className={styles.cover}>
              <i className={styles.engraving} />
              <span className={styles.imprint}>DesignVault</span>
              <b>Dv</b>
              <span className={styles.specimen}>Typography</span>
            </div>
          </div>
        </aside>
        <section className={styles.panel} aria-labelledby="auth-title">
          <h1 id="auth-title" className={styles.title}>{title}</h1>
          {children}
        </section>
      </div>
    </main>
  );
}
