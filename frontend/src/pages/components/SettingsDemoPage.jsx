import { useState } from 'react';
import { Button, FormControlLabel, List, ListItem, Paper, Switch, Typography } from '@mui/material';
import SettingsDialog from '../../components/app-core/SettingsDialog';
import ShowcasePageShell from '../../components/app/ShowcasePageShell';

export default function SettingsDemoPage() {
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  return (
    <ShowcasePageShell
      title="Settings dialog"
      description="Try the shared settings dialog. Its spacing preference applies to this sample list for this visit."
    >
      <Button variant="contained" onClick={() => setOpen(true)} sx={{ alignSelf: 'flex-start' }}>
        Open sample settings
      </Button>
      <Paper variant="outlined" sx={{ p: 2, maxWidth: 520 }}>
        <Typography variant="h6" component="h2">
          List preview
        </Typography>
        <Typography variant="body2" color="text.secondary" role="status">
          {compact ? 'Compact spacing' : 'Comfortable spacing'}
        </Typography>
        <List aria-label="Sample list">
          {['Calendar', 'Status messages', 'Settings dialog'].map((item) => (
            <ListItem key={item} divider sx={{ py: compact ? 0.5 : 1.5 }}>
              {item}
            </ListItem>
          ))}
        </List>
      </Paper>
      <SettingsDialog open={open} title="Sample settings" onClose={() => setOpen(false)}>
        <FormControlLabel
          label="Compact list spacing"
          control={
            <Switch checked={compact} onChange={(event) => setCompact(event.target.checked)} />
          }
        />
      </SettingsDialog>
    </ShowcasePageShell>
  );
}
