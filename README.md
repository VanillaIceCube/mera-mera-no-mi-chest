# 🔥 Mera Mera no Mi Chest

**Sabo’s Galley is the app for Richard’s custom dog feeder.**

[Sabo’s Galley](https://sabo.judeandrewalaba.com) connects one private feeder per account to an Arduino Nano ESP32 over HTTPS. **Dispense snack** sends a request to the board and shows the time of the last confirmed request. The Nano acknowledges receipt. Motor control is still in development.

This JudeVerse app shares its [FullStackTemplate](https://github.com/VanillaIceCube/fullstack-template/tree/18fb91c5950e51658261feb34248592f810e7fe9) foundation with [Notoli](https://github.com/VanillaIceCube/notoli) and [MacroMapper](https://github.com/VanillaIceCube/macromapper).

## 🔌 Set up the feeder

1. Sign in and select **Set up your feeder**. Enter a name such as **Kitchen** and choose **Save feeder**. Select the name later to rename or delete the feeder.
2. Open **Pair feeder**. Choose **Generate** or enter a separate feeder password. Copy it before choosing **Save password**.
3. Put the feeder ID and password in the [Nano sketch configuration](firmware/README.md) and upload the sketch. If you used an older device token, complete these steps again.
4. Choose **Test LED** to blink once without changing snack history. To replace a credential, open **Manage pairing** and choose **Change password**.

## 🍪 Send a request

Select **Dispense snack** and wait for the Nano to confirm. If the request times out, check the board before trying again. The app never resends a command automatically.

<a id="local-development"></a>

## 💻 Local development

Follow the [Docker setup](deploy/README.md#-local-development) and sign in at `http://mera-mera-no-mi-chest.localhost:3000`. Pairing and the [board test](backend/README.md#feeder-led-test) require HTTPS.

## 🚀 Tech Stack

- **Frontend** uses React, Vite and Material UI.
- **Backend** uses Django REST Framework, JWT authentication and SQLite.
- **Hardware** will use an Arduino Nano ESP32 to control the feeder.
- **Deployment** uses Docker, Nginx and GitHub Actions.

<a id="development-and-review"></a>

## 📚 Documentation

- **[Architecture](docs/ARCHITECTURE.md)** maps the app and its shared components.
- **[Agent guide](AGENTS.md)** covers the working agreements for contributors.
- **[Backend](backend/README.md)** explains the feeder API and account access.
- **[MCP](backend/apps/mcp/README.md)** describes the optional connector and its permissions.
- **[Frontend](frontend/README.md)** covers the dashboard, drawer and browser tests.
- **[Firmware](firmware/README.md)** shows how to pair the Nano ESP32 and test its LED from Django.
- **[Hardware](hardware/README.md)** links to Arduino’s board documentation and lists the design files for the feeder.
- **[Deployment](deploy/README.md)** explains local Docker profiles and production releases.
- **[Tickets](docs/TICKETS.md)** covers [issues](https://github.com/VanillaIceCube/mera-mera-no-mi-chest/issues) and the [JudeVerse project](https://github.com/users/VanillaIceCube/projects/14).
- **[Setup](docs/SETUP.md)** covers repository configuration.
- **[Workflows](docs/WORKFLOWS.md)** explains CI and [AgentHub](https://github.com/VanillaIceCube/agent-hub) reviews.
- **[Maintenance](docs/MAINTENANCE.md)** describes how to adopt shared changes.
- **[Changelog](CHANGELOG.md)** lists changes by date.

## 📜 License

[Modified MIT License (Non-Commercial Use Only)](LICENSE.md).
Commercial use requires separate permission from the copyright holder.
