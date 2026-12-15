'use client';

import { useState } from 'react';
import styles from './ConstellationPreview.module.css';
import ConstellationSky from '@/components/ConstellationSky';

type Scene = 'home' | 'catalog' | 'account';

const categories = ['Icon', 'Font & Typography', 'Stock Photos', 'Mockups'];

export default function ConstellationPreview() {
  const [scene, setScene] = useState<Scene>('home');

  return (
    <main className={styles.page}>
      <ConstellationSky preview />
      <div className={styles.content}>
        <header className={styles.header}>
          <span className={styles.logo}>DESIGNVAULT</span>
          <span className={styles.previewLabel}>BẢN XEM TRƯỚC · NỀN SAO</span>
        </header>
        <nav className={styles.nav} aria-label="Chọn màn hình xem thử">
          <div className={styles.navInner}>
            {([['home', 'Trang chủ'], ['catalog', 'Khám phá'], ['account', 'Đăng nhập']] as const).map(([id, label]) => (
              <button type="button" key={id} onClick={() => setScene(id)} aria-pressed={scene === id} className={scene === id ? styles.activeTab : ''}>
                {label}
              </button>
            ))}
          </div>
        </nav>

        {scene === 'home' && (
          <div className={styles.scene}>
            <section className={styles.hero}>
              <div className={styles.eyebrow}><span className={styles.sparkle}>✦</span> KHO TÀI NGUYÊN SÁNG TẠO</div>
              <h1>Ý tưởng của bạn.<br /><span>Không giới hạn.</span></h1>
              <p>Khám phá tài nguyên thiết kế được tuyển chọn để biến cảm hứng thành sản phẩm thật.</p>
              <div className={styles.actions}><span className={styles.primaryButton}>Khám phá tài nguyên ↗</span><span className={styles.secondaryButton}>Xem bộ sưu tập</span></div>
            </section>
            <section className={styles.cards} aria-label="Danh mục mẫu">
              {categories.map((category, index) => <div className={styles.card} key={category}><span>0{index + 1} / DANH MỤC</span><h2>{category}</h2><p>Khám phá các tài nguyên được chọn lọc</p><b>↗</b></div>)}
            </section>
          </div>
        )}

        {scene === 'catalog' && (
          <div className={styles.scene}>
            <section className={styles.hero}>
              <div className={styles.eyebrow}><span className={styles.sparkle}>✦</span> DESIGNVAULT MARKETPLACE / KHÁM PHÁ</div>
              <h1>Tìm đúng tài nguyên.<br /><span>Tạo nên khác biệt.</span></h1>
              <p>Nền sao hiện diện cả ở trang danh sách nhưng nội dung vẫn nổi bật, dễ đọc.</p>
            </section>
            <div className={styles.filterMock}><span>⌕ &nbsp; Tìm icon, font chữ, ảnh stock, mockup...</span><span>Tất cả danh mục &nbsp;⌄</span><span>Nổi bật &nbsp;⌄</span></div>
            <section className={styles.cards} aria-label="Sản phẩm mẫu">
              {['Icon System UI Kit Pro', 'Editorial Font Collection', 'Studio Mockup Pack'].map((item, index) => <div className={styles.product} key={item}><div className={styles.productArt} data-variant={index}>✦</div><span>TÀI NGUYÊN TUYỂN CHỌN</span><h2>{item}</h2><p>Xem chi tiết →</p></div>)}
            </section>
          </div>
        )}

        {scene === 'account' && (
          <div className={`${styles.scene} ${styles.accountScene}`}>
            <section className={styles.authCard}>
              <p className={styles.eyebrow}>DESIGNVAULT ACCOUNT</p>
              <h1>Đăng nhập</h1>
              <div className={styles.mockField}>Email</div>
              <div className={styles.mockField}>Mật khẩu</div>
              <div className={styles.primaryButton}>Đăng nhập</div>
              <p className={styles.authHint}>Màn hình minh họa để xem hiệu ứng nền.</p>
            </section>
          </div>
        )}
        <footer className={styles.footer}>Bản demo giao diện · Chưa thay đổi các trang đang hoạt động</footer>
      </div>
    </main>
  );
}
