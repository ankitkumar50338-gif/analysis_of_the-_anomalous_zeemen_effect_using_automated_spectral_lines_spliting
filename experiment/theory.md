### Theory

When an atom emitting spectral radiation is placed in an external static magnetic field $\mathbf{B}$, its degenerate energy levels split into multiple closely spaced sublevels. This phenomenon is known as the **Zeeman Effect**.

#### 1. Normal vs. Anomalous Zeeman Effect
- **Normal Zeeman Effect** occurs in singlet systems ($S = 0$, such as Cadmium $643.8\text{ nm}$, ${}^1D_2 \to {}^1P_1$), where orbital angular momentum alone contributes ($g_J = 1$). A spectral line splits into **3 components** (a triplet) when viewed transversely ($\perp \mathbf{B}$): one unshifted $\pi$ line ($\Delta M = 0$) and two symmetrically shifted $\sigma^\pm$ lines ($\Delta M = \pm 1$).
- **Anomalous Zeeman Effect** occurs when electron spin is non-zero ($S \neq 0$, such as Sodium $\text{D}_1/\text{D}_2$ and Mercury $546.1\text{ nm}$). Because the spin magnetic moment has a gyromagnetic ratio twice that of orbital motion, different states split by different amounts governed by the **Landé $g$-factor**:

$$g_J = 1 + \frac{J(J+1) + S(S+1) - L(L+1)}{2J(J+1)}$$

#### 2. Energy and Wavenumber Shift
Each magnetic sublevel $M_J \in \{-J, -J+1, \dots, +J\}$ experiences an energy shift:

$$\Delta E = M_J \, g_J \, \mu_B \, B$$

where $\mu_B = \frac{e\hbar}{2m_e} \approx 9.274 \times 10^{-24}\text{ J/T}$ is the **Bohr Magneton**.

For a radiative transition between upper state $(J_2, g_2, M_2)$ and lower state $(J_1, g_1, M_1)$ satisfying the electric dipole selection rule $\Delta M_J = M_2 - M_1 \in \{0, \pm 1\}$, the wavenumber shift relative to the unperturbed line $\tilde{\nu}_0 = 1/\lambda_0$ is:

$$\Delta \tilde{\nu} = (M_2 g_2 - M_1 g_1) \, \Delta \tilde{\nu}_L$$

where the **Lorentz unit** $\Delta \tilde{\nu}_L$ (in $\text{cm}^{-1}$) is:

$$\Delta \tilde{\nu}_L = \frac{\mu_B B}{100 \, h c} = \frac{e B}{400 \, \pi m_e c} \approx 0.4669 \, B \text{ cm}^{-1}$$

The corresponding wavelength shift $\Delta\lambda$ is given by $\Delta\lambda = -\lambda_0^2 \, \Delta\tilde{\nu}$.

#### 3. Standard Transitions Studied in This Lab
| Spectral Source | $\lambda_0$ (nm) | Transition | $g_2$ | $g_1$ | Total Lines | Lorentz Factors $(M_2 g_2 - M_1 g_1)$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| Sodium $\text{D}_1$ | 589.59 | ${}^2P_{1/2} \to {}^2S_{1/2}$ | $2/3$ | $2$ | 4 (Quartet) | $\pm 2/3\;(\pi),\; \pm 4/3\;(\sigma)$ |
| Sodium $\text{D}_2$ | 588.99 | ${}^2P_{3/2} \to {}^2S_{1/2}$ | $4/3$ | $2$ | 6 (Sextet) | $\pm 1/3\;(\pi),\; \pm 1,\; \pm 5/3\;(\sigma)$ |
| Mercury Green | 546.07 | ${}^3S_1 \to {}^3P_2$ | $2$ | $3/2$ | 9 (Nonet) | $0, \pm 1/2\;(\pi),\; \pm 1, \pm 3/2, \pm 2\;(\sigma)$ |
| Cadmium Red | 643.85 | ${}^1D_2 \to {}^1P_1$ | $1$ | $1$ | 3 (Normal) | $0\;(\pi),\; \pm 1\;(\sigma)$ |

#### 4. Polarization Rules
- **Transverse Observation ($\perp \mathbf{B}$):** $\pi$ lines ($\Delta M_J = 0$) are linearly polarized parallel to $\mathbf{B}$ ($\theta = 0^\circ$); $\sigma^\pm$ lines ($\Delta M_J = \pm 1$) are linearly polarized perpendicular to $\mathbf{B}$ ($\theta = 90^\circ$).
- **Longitudinal Observation ($\parallel \mathbf{B}$):** $\pi$ lines vanish completely; only circularly polarized $\sigma^+$ and $\sigma^-$ components appear.
