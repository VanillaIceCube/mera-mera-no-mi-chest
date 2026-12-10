import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { Button, Container, Typography } from '@mui/material';
import styles from './HomePage.module.css';

export default function HomePage({ onOpenComponents }) {
  return (
    <Container component="main" maxWidth="md" sx={{ py: { xs: 3, sm: 6, md: 9 } }}>
      <div className={styles.welcome}>
        <div className={styles.intro}>
          <Typography variant="h4" component="h1" className={styles.title}>
            Welcome to <span>Mera Mera no Mi Chest!</span>
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 2, mb: 3 }}>
            Try the calendar and see how the app displays status messages.
          </Typography>
          <Button variant="contained" onClick={onOpenComponents} endIcon={<ArrowForwardRounded />}>
            Explore components
          </Button>
        </div>
        <div className={styles.drawing} aria-hidden="true">
          <div className={styles.stack}>
            <div className={styles.baseSheet} />
            <div className={styles.gridSheet} />
            <div className={styles.coverSheet}>
              <img src={import.meta.env.BASE_URL + 'mera-mera-no-mi-chest-mark.svg'} alt="" />
            </div>
          </div>
        </div>
      </div>
    </Container>
  );
}
