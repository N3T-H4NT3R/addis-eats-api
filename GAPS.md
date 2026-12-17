# Known gaps

| # | Gap | Reason | Next step |
| --- | --- | --- | --- |
| 1 | The exercise project is untracked in the parent repository. | The working tree reports the whole `module-04-backend/Days/Day_73/addis--eats-api/` directory as `??`, so a normal repository clone cannot reproduce it. | Add and commit the project, then run the clean-clone procedure. |
| 2 | Persistent database and production identity are out of scope. | This learning API uses in-memory repositories and demo accounts so a clone runs without infrastructure or secrets. | Add a managed datastore and production identity provider before deployment. |

Local clean-clone and two-browser proof remain to be run in an authorized separate environment.
