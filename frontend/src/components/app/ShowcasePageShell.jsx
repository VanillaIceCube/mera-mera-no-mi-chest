import { Container, Stack, Typography } from '@mui/material';

export default function ShowcasePageShell({ title, description, children }) {
  return (
    <Container component="main" maxWidth="md" sx={{ py: { xs: 4, md: 7 } }}>
      <Typography component="h1" variant="h4">
        {title}
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 1, maxWidth: '65ch' }}>
        {description}
      </Typography>
      <Stack spacing={2} sx={{ mt: 3 }}>
        {children}
      </Stack>
    </Container>
  );
}
