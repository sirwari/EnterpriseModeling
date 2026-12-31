# Aster Optics

Meridian uses the 2026-12-31 synthetic enterprise lab as a separate monthly
dataset alongside the seeded Nordlicht simulations. Keep the two enterprises
and their OEE definitions separate. The imported OKF, Forma and lab text
sources live in fixtures/aster. The runtime rebuilds the SQLite mirror in
memory from CSVs and the reviewed schema. The original generator and database
remain external. No credentials, real records or sign-offs belong in the demo.
