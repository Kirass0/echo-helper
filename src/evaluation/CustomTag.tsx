import styles from './CustomTag.module.css';

/** The small "Custom" tag beside a Custom table's name outside a picker. */
export function CustomTag() {
  return <span className={styles.tag}>Custom</span>;
}
