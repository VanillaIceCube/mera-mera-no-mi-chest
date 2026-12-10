# Mera Mera no Mi Chest

Mera Mera no Mi Chest is a JudeVerse app for Richard’s dog, Sabo. In **Sabo’s Galley**, choose a feeder and tap **Dispense snack** to record its last snack time. Add, edit or remove feeders in the drawer.

The app stores each feeder’s address. Hardware control is still in development, so tapping the button does not send a signal to a feeder.

The app is built from [FullStackTemplate](https://github.com/VanillaIceCube/fullstack-template/tree/18fb91c5950e51658261feb34248592f810e7fe9), alongside [Notoli](https://github.com/VanillaIceCube/notoli) and [MacroMapper](https://github.com/VanillaIceCube/macromapper).

## Local development

Follow the [Docker setup](deploy/README.md#-local-development) to start React and Django at `http://mera-mera-no-mi-chest.localhost:3000`. Sign in and open the drawer to add your first feeder. Give it a name and an HTTP or HTTPS address, such as `http://kitchen-feeder.local`.

## Development and review

Read the [agent instructions](AGENTS.md) before changing the app. The [setup guide](docs/SETUP.md) covers repository configuration and the [workflow guide](docs/WORKFLOWS.md) describes CI and [AgentHub](https://github.com/VanillaIceCube/agent-hub) reviews. Issues are tracked in the [repository](https://github.com/VanillaIceCube/mera-mera-no-mi-chest/issues) and the [JudeVerse project](https://github.com/users/VanillaIceCube/projects/14).

[Modified MIT License (Non-Commercial Use Only)](LICENSE.md).
