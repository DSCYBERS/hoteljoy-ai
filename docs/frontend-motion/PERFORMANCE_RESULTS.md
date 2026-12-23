# Motion performance results

`npm run build` passes after the motion slice. The existing build still reports the known large chunks for the 3D hero, PDF renderer, XLSX, and charts. The new motion code is a small component and does not add a package dependency. LCP, INP, CLS, and frame-rate measurements require browser profiling and are not claimed here.
