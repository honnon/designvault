// Lucian UX/UI Prompt #403/#404 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/
import styles from './AuthFormMotion.module.css';

export default function AuthEyeIcon({ visible }: { visible: boolean }) {
  return <svg className={styles.eyeIcon} viewBox="0 0 20 20" aria-hidden="true"><g className={visible ? styles.eyeOpen : styles.eyeClosed}><path d="M2 10s3-5.2 8-5.2S18 10 18 10s-3 5.2-8 5.2S2 10 2 10z"/><circle cx="10" cy="10" r="2.4"/></g><path className={visible ? styles.lashesHidden : styles.lashes} d="M3 10.4c2 2.4 4.4 3.4 7 3.4s5-1 7-3.4M6 13l-1 1.6M10 14v1.8M14 13l1 1.6"/></svg>;
}
