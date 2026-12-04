# How teachers can adapt algorithm visualizations

A teacher preparing a Kazakh-language lesson needs to change the explanation at a single step, credit the original author and share the result with a class. The comparison below asks what each platform lets that teacher reuse. Access observations cover the public learning tools. A price or license absent from a page is recorded as unknown.

| Platform | Source and reuse | Price and account for learners | Who authors examples? | Interface languages observed | Code beside the visualization |
| --- | --- | --- | --- | --- | --- |
| VisuAlgo [1] | Personal offline copies permitted. The project restricts forks and variants. | Free public exploration. Some teaching and assessment functions use accounts. | Project team maintains the modules. | English, Chinese and Indonesian | Sorting includes a pseudocode trace panel. |
| Algorithm Visualizer [2] | MIT platform and MIT algorithm repository. | Source available free. Public catalog on GitHub. Hosted sign-in supports account features; anonymous playback was not verified. | Contributors submit instrumented examples to the algorithms repository. | English project materials; other interface languages unverified | The editor and tracers connect algorithm code to the visualization. |
| Python Tutor [3] | The original publication describes an open-source tool. The current site does not identify a license for its hosted version. | Public editor opens without an account. See the site for optional services. | Learners and teachers can enter their own programs and share examples. | English interface; several programming languages | The debugger steps through source alongside variables and stack frames. |
| USFCA Data Structure Visualizations [4] | Downloadable JavaScript sources. Redistribution conditions are included in the author's source examples. | Public catalog and demos open without payment or sign-in. | The author maintains the catalog and documents how to implement custom animations. | English | Varies by demo. The source download is separate from the animation. |

## SWOT for OpenAlgos

| Strengths | Weaknesses |
| --- | --- |
| JSON lessons can be edited and translated with a text editor. | The initial catalog contains six lessons. |
| Step comments, highlighted lines and structure state travel together. | Authors must keep snapshots synchronized with the algorithm. |
| The validator catches invalid references before publication. | Subject experts still need to check algorithm correctness and translation quality. |

| Opportunities | Threats |
| --- | --- |
| A Kazakh-language teaching group can adapt the existing bilingual bubble-sort example. | Larger catalogs can cover an entire course before ours does. |
| Instructors can share a reviewed sequence of lessons for one class. | Limited reviewer availability can delay new lessons. |
| A school can distribute static lessons on its own local network. | Changes to the schema could strand older classroom material without compatibility checks. |

## Positioning map

The horizontal axis describes permission to redistribute **published teaching materials**. The vertical axis describes who builds them. “Unconfirmed” means the reviewed source does not establish an open content license.

| Who creates material? | Restricted or unconfirmed reuse | Open reuse |
| --- | --- | --- |
| Project team curates the published catalog | VisuAlgo | USFCA (redistributable animation sources) |
| Teachers or community members create material | Python Tutor (user-written programs; reuse depends on their authors) | Algorithm Visualizer (contributed code); OpenAlgos (attributed lesson files) |

OpenAlgos gives teachers a portable JSON lesson they can translate, review and redistribute with attribution while keeping the explanation attached to the exact algorithm step.

## Primary sources

Accessed 2 December 2026.

1. VisuAlgo [usage terms and languages](https://visualgo.net/en) and [sorting module](https://visualgo.net/en/sorting).
2. Algorithm Visualizer [platform and contribution guide](https://github.com/algorithm-visualizer/algorithm-visualizer) and [algorithm collection and license](https://github.com/algorithm-visualizer/algorithms).
3. Python Tutor [current product and editor](https://pythontutor.com/) and [original publication](https://research.google/pubs/online-python-tutor-embeddable-web-based-program-visualization-for-cs-education/).
4. University of San Francisco [algorithm catalog](https://www.cs.usfca.edu/~galles/visualization/Algorithms.html) and [source distribution and authoring guide](https://www.cs.usfca.edu/~galles/visualization/source.html).
