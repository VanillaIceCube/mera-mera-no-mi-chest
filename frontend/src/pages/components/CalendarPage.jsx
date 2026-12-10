import { Container, Paper, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import Calendar from '../../components/app-core/Calendar';

export default function CalendarPage() {
  const [date, setDate] = useState(null);
  return (
    <Container component="main" maxWidth="md" sx={{ py: { xs: 4, md: 7 } }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Calendar
      </Typography>
      <Paper
        variant="outlined"
        sx={{ p: { xs: 2, sm: 3 }, mt: 3, maxWidth: 440, borderRadius: '10px' }}
      >
        <Stack spacing={2}>
          <Calendar label="Choose a date" value={date} onChange={setDate} />
          <Typography variant="body2" color="text.secondary" role="status">
            {date ? 'Selected date: ' + date : 'No date selected.'}
          </Typography>
        </Stack>
      </Paper>
    </Container>
  );
}
