import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  FormControl,
  FormLabel,
  Paper,
  Radio,
  RadioGroup,
  FormControlLabel,
  Stack,
  Typography,
} from '@mui/material';
import ShowcasePageShell from '../../components/app/ShowcasePageShell';

export default function RecoveryPage() {
  const [state, setState] = useState('empty');
  useEffect(() => {
    if (state !== 'retrying') return;
    const timer = setTimeout(() => setState('ready'), 650);
    return () => clearTimeout(timer);
  }, [state]);
  return (
    <ShowcasePageShell
      title="Loading & recovery"
      description="Choose a state to see how a list behaves while waiting for data, when it is empty, or after a request fails."
    >
      <FormControl>
        <FormLabel id="preview-state">Preview state</FormLabel>
        <RadioGroup
          row
          aria-labelledby="preview-state"
          value={state === 'retrying' ? 'loading' : state}
          onChange={(event) => setState(event.target.value)}
        >
          {['Loading', 'Empty', 'Failed', 'Ready'].map((label) => (
            <FormControlLabel
              key={label}
              value={label.toLowerCase()}
              control={<Radio />}
              label={label}
            />
          ))}
        </RadioGroup>
      </FormControl>
      <Paper variant="outlined" sx={{ p: 3, maxWidth: 520 }}>
        <Typography variant="h6" component="h2" sx={{ mb: 2 }}>
          Sample list
        </Typography>
        {(state === 'loading' || state === 'retrying') && (
          <Stack direction="row" spacing={1.5} alignItems="center" role="status">
            <CircularProgress size={20} />
            <span>Loading items…</span>
          </Stack>
        )}
        {state === 'empty' && <Typography role="status">No items yet.</Typography>}
        {state === 'failed' && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" onClick={() => setState('retrying')}>
                Retry
              </Button>
            }
          >
            Could not load the list.
          </Alert>
        )}
        {state === 'ready' && <Typography role="status">1 item loaded: Sample item</Typography>}
      </Paper>
    </ShowcasePageShell>
  );
}
