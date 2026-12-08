/**
 * Departments' official objectives and aims, word for word from their own pages on uswat.edu.pk
 * (fetched 8 December 2026). Nothing is fixed, shortened or translated: typos and odd line breaks stay as
 * published, because this is the department's own statement and is shown with a link to its source.
 * The headings are the ones each page uses. Departments whose page publishes neither are left out, and
 * their website page shows no Objectives section.
 *
 * Loaded by `npm run department-objectives` (scripts/seed/department-objectives.ts).
 */

export interface ObjectivesBlock {
  type: 'p' | 'li';
  text: string;
}

export interface DepartmentObjectives {
  /** The official page the text is taken from. */
  source: string;
  /** One section per heading on the page (DCST: "Aims" and "Objective"). */
  sections: Array<{ heading: string; blocks: ObjectivesBlock[] }>;
}

/** By department slug. */
export const DEPARTMENT_OBJECTIVES: Record<string, DepartmentObjectives> = {
  "computer-and-software-technology": {
    source: "https://uswat.edu.pk/department-of-computer-and-software-technology/",
    sections: [
      {
        heading: "Aims",
        blocks: [
          { type: "p", text: "The Department of Computer Science at University of Swat aims to provide education and training at all levels to contribute to the national pool of computer scientists who can meet the demands of the industry and the academia." },
        ],
      },
      {
        heading: "Objective",
        blocks: [
          { type: "p", text: "The recent advances in Computer Science have been key contributors to the information technology revolution. Computer software has gained tremendous importance and a huge software industry has evolved in the last two decades. Due to its industrial significance, research and development work in this discipline has also gained a lot of importance and substantial resources are being allocated for this purpose." },
          { type: "p", text: "The BS (AI) program gives the students an in-depth knowledge they need to transform large and complex scenarios into actionable decisions. The program and its curriculum focus on how complex inputs — such as knowledge, vision, language and huge databases — can be used to make decisions to enhance human capabilities. The curriculum of the BS (AI) program includes coursework in computing, mathematics, automated reasoning, statistics, computational modeling, introduction to classical artificial intelligence languages and case studies, knowledge representation and reasoning, artificial neural networks, machine learning, natural language processing, vision and symbolic computation. The program also encourages students to take courses in ethics and social responsibility, with the opportunity to participate in long term projects in which artificial intelligence can be applied to solve problems that can change the world for the better — in areas like agriculture, defense, healthcare, governance, transportation, e-commerce, finance and education." },
          { type: "p", text: "BS (Data Science) has a dual emphasis on basic principles of statistics and computer science, with foundational training in statistical and mathematical aspects of data analysis. This program develops foundation on broad computer science principles, including algorithms, data structures, data management and machine learning. This program will prepare graduates for a career in data analysis, combining foundational statistical concepts with computational principles from computer science." },
        ],
      },
    ],
  },
  "english-and-foreign-languages": {
    source: "https://uswat.edu.pk/department-of-english-and-foreign-languages/",
    sections: [
      {
        heading: "Objectives",
        blocks: [
          { type: "p", text: "After successful completion of their courses, our students should be able to:" },
          { type: "li", text: "become proficient users of English in written and oral forms comprehend," },
          { type: "li", text: "appreciate and evaluate different genres of literature" },
          { type: "li", text: "understand and analyze English language from Linguistics and Applied Linguistics perspectives" },
          { type: "li", text: "demonstrate the ability to engage in comparative analysis of literary texts" },
          { type: "li", text: "have motivation to be lifelong learners" },
          { type: "li", text: "understand and practice research related to their field of study" },
        ],
      },
    ],
  },
  "islamic-and-arabic-studies": {
    source: "https://uswat.edu.pk/department-of-islamic-and-arabic-studies/",
    sections: [
      {
        heading: "Aims and objectives",
        blocks: [
          { type: "li", text: "To enable the students to understand the real message of Islam." },
          { type: "li", text: "To help them develop their thinking and creative abilities in the field of Arabic which is language of Quran and Sunnah." },
          { type: "li", text: "To prepare groups of students, who are not only the custodians of religious traditions, but also able to cope with the challenges of modern World problems." },
          { type: "li", text: "To establish a cadre of specialists and professionals in different fields of Islamic Studies who can provide effective leadership and conduct quality research in various areas of Islamic and Arabic Studies." },
          { type: "li", text: "To prepare students to interpret the Holy Quran and sayings of the Prophet Muhammad (SAW)." },
          { type: "li", text: "To develop the analytical abilities of the graduates for the study of modern social sciences in the light of Islamic Teachings." },
        ],
      },
    ],
  },
  "law-and-shariah": {
    source: "https://uswat.edu.pk/department-of-law-sharia/",
    sections: [
      {
        heading: "Objectives",
        blocks: [
          { type: "li", text: "To update our curriculum regularly to cater the needs of present and future so that our law graduates are going to be the asset for both bar and bench." },
          { type: "li", text: "To develop assessment ability and analysis skills of both common law and Islamic Law amongst students." },
          { type: "li", text: "To streamline the various courses that already existed as part of the previous LL.B. Sharia & Law Program." },
          { type: "li", text: "To compensate students for the time consumed by them in studying Arabic Language by awarding them Diploma of Arabic Language for Study of Sharia (DASS)." },
          { type: "li", text: "To socialize the students with various ambiguous situation requiring decision making." },
          { type: "li", text: "To develop ethical, moral & religious values amongst students." },
        ],
      },
    ],
  },
  "economics-and-development-studies": {
    source: "https://uswat.edu.pk/department-of-economics-and-development-studies/",
    sections: [
      {
        heading: "Objectives",
        blocks: [
          { type: "li", text: "To equip students with sound theoretical and applied knowledge in line with the international standards." },
          { type: "li", text: "To enlighten the students with the economic and development challenges in the country and around the world." },
          { type: "li", text: "To prepare a capable human resource having sufficient knowledge with research skills for contributing to various institutions and society." },
          { type: "li", text: "To provide policy input on various key issues of the economy to the stakeholders through publishing policy briefs and scholarly articles." },
          { type: "li", text: "To establish linkages with various national and international institutions to promote research and academic activities." },
        ],
      },
    ],
  },
  "botany": {
    source: "https://uswat.edu.pk/department-of-botany/",
    sections: [
      {
        heading: "Objectives",
        blocks: [
          { type: "p", text: "Following is the specific objectives of the department of Botany." },
          { type: "li", text: "Preparation of an out-standing faculty of scientific researchers well qualified and having great experiences and contribution in the field of Botany and biodiversity, opening ways to conserve national natural resources and bio-civilized heritage." },
          { type: "li", text: "Contribution in implementing studies and researches pertaining to indentify natural resources, wildlife, and making constructive programs to accomplish better utilization of indigenous plant resources." },
          { type: "li", text: "To make sure, the parallelism to current events and scientific interests in biotic components of environmental issues, facing their problems, and inspiring hope for insuring better life." },
          { type: "li", text: "Contribution in accomplishment of national policies aiming at protecting live organisms, performing studies and taking care of environmental issues in the purpose of finding appropriate solutions at local and international levels." },
          { type: "p", text: "The Department is emphasizing research in following areas: ecological analysis of forest ecosystems of northern Parts of Pakistan including plant biodiversity inventory and conservation; ecology of agro-forestry ecosystem; microbial diversity and its conservation; survey of plant genetic resources of the region, their taxonomic characterization and establishment of physical and electronic herbaria; establishment of gene bank, cryo-preservation of genetic resources, molecular characterization of rare, endangered and endemic plants, documentation of plant genetic resources. Identification and isolation of genes coding desirable traits and their use in plant improvement programmes, molecular phylogeny and ecology. These studies may help generate economic value in terms of extractable plant products, compounds, genes and species, for conservation of ecosystems and plant genetic resources for utilization and economic well-being of the people.\nThe department is planning to establish “Alpine Botanical Garden, Mountain Herbarium and Biodiversity Conservation Society (BCS)” which will provide a variety of services to the people of the area and will link our department to the national and international research organizations and Universities for the exchange of students and faculty members." },
        ],
      },
    ],
  },
  "psychological-studies": {
    source: "https://uswat.edu.pk/department-of-psychological-studies/",
    sections: [
      {
        heading: "Aims and Objectives",
        blocks: [
          { type: "li", text: "To provide excellent education." },
          { type: "li", text: "To train and prepare graduate students, for careers in scientific psychology and scientifically based professional practice." },
          { type: "li", text: "To carry out these educational goals on the principles of scholarly excellence, interdisciplinary collaboration and wide ranging psychological services." },
          { type: "li", text: "To assist students in developing skills and knowledge necessary for success in endeavors after completion of the degree." },
          { type: "li", text: "To impart a high quality and versatile education in congenial learning environment, where students are motivated to acquire modern knowledge in the field of psychology and prove as effective practitioners and scholars in the future and hence to contribute to the development of the country by working on psychological and social problems." },
        ],
      },
    ],
  },
  "social-and-gender-studies": {
    source: "https://uswat.edu.pk/department-of-social-and-gender-studies/",
    sections: [
      {
        heading: "Objectives",
        blocks: [
          { type: "li", text: "To educate and train students with a multidisciplinary approach." },
          { type: "li", text: "To facilitate students in their academic and professional goals." },
          { type: "li", text: "To train students to be socially active and productive citizens of the society." },
        ],
      },
    ],
  },
  "tourism-and-hospitality": {
    source: "https://uswat.edu.pk/department-of-tourism-and-hospitality/",
    sections: [
      {
        heading: "Aims of the Department",
        blocks: [
          { type: "p", text: "The Department of Tourism and Hospitality at the University of Swat aims to:" },
          { type: "li", text: "Deliver world-class education in tourism, hospitality, and related disciplines through a blend of theoretical knowledge, practical training, and industry engagement." },
          { type: "li", text: "Promote sustainable and responsible tourism practices that preserve cultural heritage, support local communities, and protect natural resources." },
          { type: "li", text: "Serve as a regional hub for tourism and hospitality research, generating insights that contribute to policy-making, industry innovation, and destination development." },
          { type: "li", text: "Build strong partnerships with national and international institutions, industry leaders, and government bodies to foster knowledge exchange and career opportunities for graduates." },
        ],
      },
      {
        heading: "Objectives of the Department",
        blocks: [
          { type: "p", text: "To achieve its aims, the Department seeks to:" },
          { type: "li", text: "Provide high-quality undergraduate and future postgraduate programs aligned with global standards and industry needs." },
          { type: "li", text: "Incorporate experiential learning opportunities such as internships, fieldwork, industry projects, and study tours to ensure real-world exposure." },
          { type: "li", text: "Encourage innovation and entrepreneurship in tourism and hospitality, empowering students to create new ventures and business solutions." },
          { type: "li", text: "Organize workshops, seminars, and professional certifications in collaboration with industry experts to enhance students’ skills and employability." },
          { type: "li", text: "Position the University of Swat as a center of excellence in tourism and hospitality education in Pakistan and the wider region." },
        ],
      },
    ],
  },
  "zoology": {
    source: "https://uswat.edu.pk/department-of-zoology/",
    sections: [
      {
        heading: "Objectives",
        blocks: [
          { type: "p", text: "The main goals and objectives of the Centre are to:" },
          { type: "li", text: "train students in a wide range of science-based skills that provide the learning base for future leadership and teaching careers in national and international organizations such as universities, colleges, schools, wildlife and fisheries departments, health sectors, agriculture, environmental management, publishing, research and management." },
          { type: "li", text: "to offer a modular course of lectures and associated seminars, research projects and practical classes, supported by supervision and mentorship where appropriate." },
          { type: "li", text: "to promote training in practical and conceptual skills in sub-discipline such as developmental biology, animal behavior, parasitology, entomology and fisheries among others." },
          { type: "li", text: "to provide professional training in effective verbal and written communication skills." },
        ],
      },
    ],
  },
  "education-and-staff-training": {
    source: "https://uswat.edu.pk/department_of_education_and_staff_training/",
    sections: [
      {
        heading: "Objectives",
        blocks: [
          { type: "p", text: "The aim of the B.Ed (4 Year), ADE and MPhil programs are to produce educational managers, teacher educators and researchers. The Centre aims to inculcate such qualities in students so that they are able to influence through their insight in education, educational policies and practices not only in Pakistan but also internationally." },
        ],
      },
    ],
  },
  "pakistan-studies": {
    source: "https://uswat.edu.pk/department_of_pakistan_studies/",
    sections: [
      {
        heading: "Objectives and Outcomes of Pakistan Studies",
        blocks: [
          { type: "li", text: "To build a state of the art education and research institution for producing quality knowledge in the field of Pakistan Studies. To connect with fellow scholars in the field of Area Studies in the country, region and global levels." },
          { type: "li", text: "In order to create awareness among the students about the “Vision of Pakistan”, as given by our leaders during the freedom movement and after the emergence of Pakistan. This approach will, hopefully, bring an element of objectivity in explaining the creation of Pakistan. It will also educate the students about the nature of the state of Pakistan as envisioned by its Founding Fathers." },
          { type: "li", text: "In view of aforementioned objectives, the course framework is sought to be issue-oriented. It seeks to cover Pakistan’s image and its evolution from ancient times till date in the backdrop of political, historical, cultural, social and economic fields." },
          { type: "li", text: "The issues of human rights have been given equal weightage in the Centre, so as to provide guidelines for reshaping Pakistani society on constructive lines, and ridding it of all sorts of evils, impediments, exploitation and oppression, as envisioned by Quaid-i-Azam Muhammad Ali Jinnah." },
          { type: "li", text: "Since a state cannot survive without a body of citizens integrated and united as a coherent nation, the issues concerning Pakistan’s march towards actualizing its vision of a modern-liberal Islamic republic have been dealt with in some detail." },
        ],
      },
    ],
  },
};
