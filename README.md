# StarMint

[Visit StarMint](https://sc-starmint.ai/) · [简体中文](README.zh-CN.md) · [Self-hosting guide](DEPLOY.md)

StarMint is an open-source marketplace for AI projects and talent worldwide. Companies, teams and individuals can **post projects for free**, invite people and compare proposals. Developers, creators, students and studios can showcase their skills and portfolios, quote a price and delivery time, and submit work for review.

![StarMint home with paths to hire talent and find work](public/home-en.jpg)

Choose **Hire talent** to [browse profiles](https://sc-starmint.ai/?lang=en#/talents) or **Find work** to [explore briefs](https://sc-starmint.ai/?lang=en#/projects). Neither choice requires an account or locks you into a role. The nine project ideas on the homepage open labeled sample briefs that double as templates.

- **Find work** across AI agents, media production, web and app development, automation, customer support, model deployment, analytics, e-commerce and training. Use a project template or write your own brief.
- **Find talent** by background, skills, AI specialties, working languages and availability. Choose whether to list your own profile publicly.
- **Workspace** tracks projects, proposals, invitations, deliveries and revisions. One account can switch between **Client** and **AI talent**.

Each project uses **USD, CNY, EUR, JPY, GBP or KRW**. Enter budgets and quotes in whole units of the project's currency. Switching languages leaves the currency unchanged. StarMint does not convert amounts, charge users, process payments or hold funds in escrow.

## Run locally

Use Node.js 24 or newer with npm. StarMint uses built-in HTTP and SQLite modules and native browser ES modules. There are no dependencies to install or assets to build.

```sh
git clone https://github.com/norewsin-web/starmint-marketplace.git
cd starmint-marketplace
npm test
npm start
```

Open [StarMint locally](http://127.0.0.1:3000/). The server creates `data/starmint.sqlite` on first launch. Tests use temporary databases and separate loopback ports.

Switch languages from the menu or add `?lang=zh-CN` for [Simplified Chinese](http://127.0.0.1:3000/?lang=zh-CN). Supported codes are `en` (default), `zh-CN`, `ja` and `ko`. User submissions stay in their original language.

## Record a local walkthrough

![Project directory with example briefs and budgets](public/preview.jpg)

Nine briefs and six profiles marked **Example** are read-only illustrations. They represent no real accounts or transactions. In each directory the source menu next to the heading switches between **Sample data** and **Marketplace**. Each directory defaults to published entries when present. Samples are never included in marketplace totals.

Switch between the list to compare offers at a glance and cards to preview briefs or bios. The sidebar shows how many results match each specialty with your other filters applied. On smaller screens, use the specialty menu above the results.

The figures describe the filtered results, including rows beyond the current page. Duration is the time from posting to deadline in calendar days (UTC+8). Bars compare durations to the longest match. The budget median uses only the most common currency in the results, preferring USD on a tie. Select a currency to narrow the comparison. The globe can be paused and respects reduced motion. Its routes are illustrative.

1. Open the local site in a normal window and a private window. Register two accounts with different test emails and unique passwords. Choose **Hire talent** in one and **Offer my skills** in the other. Start recording after sign-in.
2. As the client, open an example brief and choose **Use this template**. Customize the goals, acceptance criteria, currency and budget. Set a deadline of tomorrow or later (UTC+8) and publish.
3. As the talent, choose **Showcase your skills**. Add skills, specialties, working languages and an optional portfolio link. Enable public listing and availability, then save.
4. As the client, open **Find talent** and invite the new profile to the project.
5. As the talent, open **Workspace** → **Invitations** and send a proposal. To compare bids, submit another from a third account in a separate browser profile.
6. As the client, choose a proposal. From the selected account, submit an HTTPS link and notes. Use a placeholder like `https://example.org/draft` for recording.
7. Request changes as the client, resubmit from the selected account, then choose **Accept and complete** as the client.

Refresh when switching windows. Project ownership and selection determine permissions even if you switch roles.

## Privacy and limits

- Project details and published profiles are public. Account emails stay private. Bookmarks, language, motion and view preferences stay in the browser.
- Owners see all proposals. Bidders see only their own. Only the owner and selected bidder can view submissions and feedback in the app. Configure external file permissions separately.
- Each account can bid once per project and cannot bid on its own projects. Selection closes bidding. Selection and final acceptance are irreversible.
- StarMint uses salted scrypt hashes, HTTP-only session cookies, same-origin JSON writes and per-IP rate limits. It lacks email verification, password recovery and identity checks.
- Use HTTPS for public deployments. Never commit databases, SQLite sidecar files, backups, credentials or secrets. See [Deployment](DEPLOY.md).

## License and credits

The original application code uses the [MIT License](LICENSE).

- Tabler Icons 3.62 supplies the interface icons under the [MIT License](licenses/Tabler-Icons.txt).
- The lens in [glass.js](public/glass.js) adapts the edge profile from [Jared Bixler’s Liquid Glass](https://github.com/jbbixler/liquid-glass/blob/c32a649024b1de44952c024ab14776a19a8abd9f/src/liquid-glass.js), under the [MIT License](licenses/Liquid-Glass.txt). Chromium uses SVG displacement, with CSS frosted surfaces as the fallback.
- The Geist Latin variable font uses the [SIL Open Font License 1.1](licenses/Geist.txt).
- The dot globe uses [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) land shapes sampled from [world-atlas](https://github.com/topojson/world-atlas) 2.0.2 at 1:50m resolution. See the [license](licenses/World-Atlas.txt).
