import { Button, Container, Paper, Stack, Typography } from '@mui/material';

export default function StatusMessagesPage({ showSnackbar }) {
  return (
    <Container component="main" maxWidth="md" sx={{ py: { xs: 4, md: 7 } }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Status messages
      </Typography>
      <Paper
        variant="outlined"
        sx={{ p: { xs: 2, sm: 3 }, mt: 3, maxWidth: 440, borderRadius: '10px' }}
      >
        <Typography component="h2" variant="h6">
          Snackbar
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Preview the messages an action can display.
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button
            variant="contained"
            onClick={() => showSnackbar('success', 'Example success message.')}
          >
            Show success
          </Button>
          <Button
            variant="outlined"
            onClick={() => showSnackbar('error', 'Example error message.')}
          >
            Show error
          </Button>
        </Stack>
      </Paper>
    </Container>
  );
}
