# Mixie swarm directory

[Live gallery](https://rain-1.github.io/rattle-mixie/swarm/) · [Interactive timeline](https://rain-1.github.io/rattle-mixie/swarm/timeline.html) · [Download all portraits and maps](https://rain-1.github.io/rattle-mixie/swarm/mixie-swarm.zip)

Open [the gallery](index.html) locally to browse all five batches, filter for peer contacts and open the [original portraits](avatars/). The [roster](roster.csv) lists every agent's handle, chosen name, assignment and direct contacts. The coordinator is Relay (`/root`). Names can repeat. The gallery shortens each agent path by omitting the common `/root` prefix.

## [Swarm timeline](timeline.html)

[View the standalone SVG](timeline.svg) or open the HTML timeline and select an avatar to trace direct contacts. Use **Peer links** to highlight the six agents who exchanged messages outside the coordinator. Press Escape to reset.

The clock uses UTC. Each avatar’s vertical position comes from the creation time of its original agent thread. Each batch fills the same height, so the scale changes and the gaps between batches are compressed. Arrows indicate message direction, not message time. The central line and all teal branches belong to Relay (`/root`).

## Who talked to whom

Every agent communicated with the coordinator. Six agents also had direct contact with another agent. The original task activity records show four pairs.

| Batch | Sender | Recipient | Topic |
| --- | --- | --- | --- |
| 2 | [Flint · overflow](avatars/overflow.svg) | [Rowan · execution](avatars/execution.svg) | Overflow helper interface and failure tests |
| 2 | [Rowan · execution](avatars/execution.svg) | [Sable · safety](avatars/safety.svg) | Paths execution theorem and wrapper integration, both directions |
| 2 | [Meridian · launch](avatars/launch.svg) | [Sable · safety](avatars/safety.svg) | Launch integration and the final exit proof |
| 4 | [Echo · unique](avatars/unique.svg) | [Waypoint · relocate](avatars/relocate.svg) | Coordinating the change to `FrameBudget.access` |

All 40 original agents answered the roll call and drew their own SVG portraits. I cross-checked their reports against the original five batches of agent activities in this conversation. Arrows represent recorded directions of contact. The map excludes the roll call, common repository access and code dependencies. It covers these five batches only.
