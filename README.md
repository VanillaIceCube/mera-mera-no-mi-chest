# 🔥 Mera Mera no Mi Chest

**Sabo’s Galley is the app for Richard’s custom dog feeder.**

When did Sabo last get a snack? Richard can open [Sabo’s Galley](https://sabo.judeandrewalaba.com), choose a feeder and see the last time he recorded one for his dog.

**Dispense snack** currently simulates a feeding. It saves the time without contacting the feeder. Hardware control is still in development.

This JudeVerse app shares its [FullStackTemplate](https://github.com/VanillaIceCube/fullstack-template/tree/18fb91c5950e51658261feb34248592f810e7fe9) foundation with [Notoli](https://github.com/VanillaIceCube/notoli) and [MacroMapper](https://github.com/VanillaIceCube/macromapper).

## ✨ Features

- Give each feeder a name and save its local network address.
- Record a snack with one tap and check the last snack time for each feeder.
- Rename a feeder or update its address without losing its last snack time.
- Manage your own feeders from the drawer. Other accounts can’t see or change them.

## 🔍 Feature Highlights

<details open>
<summary><strong>Track snacks separately for each feeder</strong></summary>

In this example, Richard selects **Kitchen** and taps **Dispense snack**. The time appears below the button. When he switches to **Porch**, the screen still says **No snacks yet**. Switching back to **Kitchen** brings its timestamp back.

<a href="https://github.com/user-attachments/assets/6ce8e733-fc32-459b-b750-b70e173d233e"><img src="https://github.com/user-attachments/assets/6ce8e733-fc32-459b-b750-b70e173d233e" width="260" alt="Kitchen selected in Sabo’s Galley with the last snack recorded at 3:18 PM."></a> <a href="https://github.com/user-attachments/assets/d3a03180-9aba-4197-a871-0b8219094838"><img src="https://github.com/user-attachments/assets/d3a03180-9aba-4197-a871-0b8219094838" width="260" alt="Porch selected on the same dashboard with No snacks yet below the button."></a>

</details>

<details>
<summary><strong>Set up a feeder</strong></summary>

Open the menu in the top right and choose **Add feeder**. Enter a name and an HTTP or HTTPS address, then tap **Save feeder**. Use the pencil to edit a feeder later. Deleting it also removes its last snack time.

<a href="https://github.com/user-attachments/assets/425b000d-f448-4216-bd03-f5419e570ca9"><img src="https://github.com/user-attachments/assets/425b000d-f448-4216-bd03-f5419e570ca9" width="260" alt="Add feeder form filled in with Kitchen and http://kitchen-feeder.local."></a> <a href="https://github.com/user-attachments/assets/fe179bed-418a-48c2-9d69-94299a03c7b3"><img src="https://github.com/user-attachments/assets/fe179bed-418a-48c2-9d69-94299a03c7b3" width="260" alt="The drawer lists Kitchen and Porch with edit and delete controls beside each feeder."></a>

</details>

<a id="local-development"></a>

## 💻 Local development

Follow the [Docker setup](deploy/README.md#-local-development) and sign in at `http://mera-mera-no-mi-chest.localhost:3000`. To try the example without hardware, add **Kitchen** at `http://kitchen-feeder.local` and **Porch** at `http://porch-feeder.local`.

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
