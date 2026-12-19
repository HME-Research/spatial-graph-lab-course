# A door of one's own

Ketong Wang | 26097680 | toolkit/u680-kw

Open either original design with **Open toolkit design**. The numbers below are room IDs. One step crosses one link.

1. Select the porch (#1). In Analyse > Node, show **Room depth (BFS)**. A has two deepest rooms at 3 steps. B has one at 4.
2. In Analyse > Network, show **Shared bath routes**. A clear route starts in a bedroom and avoids every other bedroom and all private bathrooms. The value is the number of clear bedrooms. Only clear bedrooms get distances. The text distinguishes a forced crossing from no route.
3. In Transform, choose **Add a hall door** and Run. Check the preview and Apply. Repeat step 2. Expect 1/2 to become 2/2 in A and 1/4 to become 4/4 in B. A second run adds nothing. Undo or reopen the design to recover the baseline.

Set Room name for readable BFS results. Set Shared bath to true only for household bathrooms. A private en suite is excluded even for its owner because the test concerns access to a common facility. The door rule checks the grid wall only. It does not check structure, plumbing or door swings.
