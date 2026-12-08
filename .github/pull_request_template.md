## What and why

<!-- What does this change, and which issue does it address? -->

## How it was checked

- [ ] `npm test --prefix src/ui` and `npm run build --prefix src/ui`
- [ ] `dotnet test tests/EmberDeck.Tests/EmberDeck.Tests.csproj`
- [ ] `powershell -File scripts/security/Invoke-SecurityAudit.ps1 -Mode Full` passed
- [ ] Interface changes checked in the real host (`scripts/Test-UI.ps1`); pictures renewed if the look changed (`scripts/showcase/Update-Showcase.ps1 -Only <scene>`)
- [ ] `CHANGELOG.md` (*Unreleased*) and the affected guide in `docs/` updated
- [ ] No credentials, personal data, real paths, addresses or private screenshots in code, tests, docs or images
- [ ] New dependencies explained (or none)
