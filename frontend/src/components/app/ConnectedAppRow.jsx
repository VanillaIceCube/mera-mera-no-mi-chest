import CableOutlined from '@mui/icons-material/CableOutlined';
import { Box, Button, Stack, Typography } from '@mui/material';

export default function ConnectedAppRow({ name, clientId, disabled, onRevoke }) {
  return (
    <Stack direction="row" sx={{ alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
      <CableOutlined color="primary" aria-hidden="true" />
      <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        <Typography sx={{ fontWeight: 650 }}>{name}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
          {clientId}
        </Typography>
      </Box>
      <Button disabled={disabled} onClick={onRevoke} aria-label={`Revoke ${name}`}>
        Revoke
      </Button>
    </Stack>
  );
}
