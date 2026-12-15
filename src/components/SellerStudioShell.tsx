'use client';

import type { ReactNode } from 'react';
import Header from '@/components/Header';
import SellerStudioNav from '@/components/SellerStudioNav';
import { useAuth } from '@/context/AuthContext';
import styles from './SellerStudioShell.module.css';

export default function SellerStudioShell({ title, description, children, eyebrow = 'SELLER STUDIO' }: {
  title: string;
  description?: string;
  children: ReactNode;
  eyebrow?: string;
}) {
  const { user } = useAuth();
  const name = user?.name?.trim() || user?.email?.split('@')[0] || 'Nhà sáng tạo';
  const initials = name.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase('vi')).join('') || 'DV';

  return (
    <main className={styles.page}>
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <section className={styles.container}>
        <p className={styles.breadcrumb}><span>DESIGNVAULT</span><span aria-hidden="true">/</span><span>SELLER STUDIO</span></p>
        <header className={styles.hero}>
          <div className={styles.identity}>
            <div className={styles.avatar} aria-hidden="true">{initials}</div>
            <div className={styles.titleBlock}>
              <p className={styles.eyebrow}>{eyebrow}</p>
              <h1>{title}</h1>
              {description && <p className={styles.description}>{description}</p>}
            </div>
          </div>
          <aside className={styles.accountMeta} aria-label="Tài khoản nhà sáng tạo">
            <span className={styles.roleBadge}><span aria-hidden="true" className={styles.statusDot} />{user?.role === 'admin' ? 'ADMIN VIEW' : 'NHÀ SÁNG TẠO'}</span>
            <strong>{name}</strong>
            <span className={styles.email}>{user?.email}</span>
          </aside>
        </header>
        <SellerStudioNav />
        <div className={styles.content}>{children}</div>
      </section>
    </main>
  );
}
