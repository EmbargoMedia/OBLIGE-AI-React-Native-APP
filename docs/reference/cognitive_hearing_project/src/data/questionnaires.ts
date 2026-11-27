/**
 * Clinical Hearing Risk Questionnaires (Canonical Single-Language English Source).
 *
 * Stored answer keys (e.g., dependsOn.expectedAnswer and question.options) preserve
 * canonical database/scoring identifiers used by src/utils/scoring.ts and Supabase.
 * Display text is automatically localized into the active language at runtime.
 */
import { QuestionnaireStage } from '../types';

export const INFANT_QUESTIONNAIRE_MAP: Record<string, QuestionnaireStage> = {
  "4-6": {
    "stageKey": "4-6",
    "title": "4–6 Month Hearing Risk Questionnaire",
    "targetAge": "4–6 months old",
    "respondent": "Caregiver",
    "citation": "Lee Jiyoung et al. (2016), “Development of a Hearing Questionnaire for Infant Health Screening”",
    "citationUrl": "https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART002100342",
    "description": "Checks your child’s responses to sound and newborn hearing screening history.",
    "questions": [
      {
        "id": 1,
        "text": "Does your baby wake up, startle, or change facial expression in response to loud sounds?"
      },
      {
        "id": 2,
        "text": "When hearing a familiar voice, does your baby become quiet or stop moving as if listening?"
      },
      {
        "id": 3,
        "text": "Can your baby make a variety of sounds (cooing, gurgling, high-pitched squeals, etc.)?"
      },
      {
        "id": 4,
        "text": "Did your baby have a newborn hearing screening (hearing test)?"
      },
      {
        "id": 5,
        "text": "If the answer above was “Yes,” were the hearing test results good (passed in both ears or no abnormality)?",
        "note": "Answer only if question 4 was “Yes.” (Skip if “No.”)",
        "dependsOn": {
          "questionId": 4,
          "expectedAnswer": "예"
        }
      },
      {
        "id": 6,
        "text": "Was your baby admitted to the neonatal intensive care unit (NICU) for 5 days or more after birth?"
      }
    ]
  },
  "9-12": {
    "stageKey": "9-12",
    "title": "9–12 Month Hearing Risk Questionnaire",
    "targetAge": "9–12 months old",
    "respondent": "Caregiver",
    "citation": "Lee Jiyoung et al. (2016), “Development of a Hearing Questionnaire for Infant Health Screening”",
    "citationUrl": "https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART002100342",
    "description": "Assesses sound localization and early babbling communication development.",
    "questions": [
      {
        "id": 1,
        "text": "Does your baby respond to their name, a phone ringing, human voices, and similar sounds?"
      },
      {
        "id": 2,
        "text": "Does your baby babble even when alone?"
      },
      {
        "id": 3,
        "text": "Does your baby look toward the source of a sound?"
      },
      {
        "id": 4,
        "text": "When you speak to your baby, do they listen attentively?"
      },
      {
        "id": 5,
        "text": "Does your baby sometimes make speech-like sounds starting with sounds like “b,” “p,” or “m”?"
      }
    ]
  },
  "18-24": {
    "stageKey": "18-24",
    "title": "18–24 Month Hearing Risk Questionnaire",
    "targetAge": "18–24 months old",
    "respondent": "Caregiver",
    "citation": "Lee Jiyoung et al. (2016), “Development of a Hearing Questionnaire for Infant Health Screening”",
    "citationUrl": "https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART002100342",
    "description": "Assesses voice discrimination and understanding of basic words and instructions.",
    "questions": [
      {
        "id": 1,
        "text": "Can your child tell where an ordinary-volume sound is coming from in any direction?"
      },
      {
        "id": 2,
        "text": "Does your child understand and respond to simple yes/no questions such as “Are you hungry?” or “Do you need the toilet?”"
      },
      {
        "id": 3,
        "text": "Can your child say their own name (even if not perfectly)?"
      },
      {
        "id": 4,
        "text": "If you name a picture in a book, can your child point to the correct picture?"
      },
      {
        "id": 5,
        "text": "Does your child understand simple spoken instructions such as “Give me the cup” or “Bring the ball”?"
      }
    ]
  },
  "30-36": {
    "stageKey": "30-36",
    "title": "30–36 Month Hearing Risk Questionnaire",
    "targetAge": "30–36 months old",
    "respondent": "Caregiver",
    "citation": "Lee Jiyoung et al. (2016), “Development of a Hearing Questionnaire for Infant Health Screening”",
    "citationUrl": "https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART002100342",
    "description": "Checks vocabulary growth, two-word combinations, and a history of frequent ear infections.",
    "questions": [
      {
        "id": 1,
        "text": "Is the number of words your child says steadily increasing?"
      },
      {
        "id": 2,
        "text": "Can your child put two words together (e.g., “Give it all,” “Read a book”)?"
      },
      {
        "id": 3,
        "text": "Does your child turn the TV volume up louder than other people do?"
      },
      {
        "id": 4,
        "text": "Can your child use words containing consonant sounds such as g/k, d, p, and k?"
      },
      {
        "id": 5,
        "text": "Has your child had acute middle-ear infections repeatedly? (4 or more in 6 months, 6 or more in a year)"
      }
    ]
  },
  "42-48": {
    "stageKey": "42-48",
    "title": "42–48 Month Hearing Risk Questionnaire",
    "targetAge": "42–48 months old",
    "respondent": "Caregiver",
    "citation": "Lee Jiyoung et al. (2016), “Development of a Hearing Questionnaire for Infant Health Screening”",
    "citationUrl": "https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART002100342",
    "description": "Assesses whispered speech in both ears, pronunciation clarity, and language development compared with peers.",
    "questions": [
      {
        "id": 1,
        "text": "In a quiet place, standing about an arm’s length behind your child and covering one ear at a time, can they correctly repeat whispered words (e.g., “pencil,” “school”) on both sides?"
      },
      {
        "id": 2,
        "text": "Can you understand most of what your child says?"
      },
      {
        "id": 3,
        "text": "Was your child admitted to the neonatal intensive care unit (NICU) for 5 days or more after birth?"
      },
      {
        "id": 4,
        "text": "Is your child’s pronunciation accurate?"
      },
      {
        "id": 5,
        "text": "Does your child speak as well as other children the same age?"
      }
    ]
  },
  "54-60": {
    "stageKey": "54-60",
    "title": "54–60 Month Hearing Risk Questionnaire",
    "targetAge": "54–60 months old",
    "respondent": "Caregiver",
    "citation": "Lee Jiyoung et al. (2016), “Development of a Hearing Questionnaire for Infant Health Screening”",
    "citationUrl": "https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART002100342",
    "description": "Checks story comprehension, following multi-step instructions, and understanding spatial words (prepositions).",
    "questions": [
      {
        "id": 1,
        "text": "Can your child listen to a simple story and answer questions about it?"
      },
      {
        "id": 2,
        "text": "Can your child express themselves naturally in simple sentences?"
      },
      {
        "id": 3,
        "text": "Can your child understand and follow a two-step instruction? (e.g., “Pick up the book and put it in the bag.”)"
      },
      {
        "id": 4,
        "text": "Can your child talk about things that happened at daycare, the playground, or a friend’s house?"
      },
      {
        "id": 5,
        "text": "Can your child use words containing consonant sounds such as s, z, j, and ch?"
      },
      {
        "id": 6,
        "text": "Does your child understand prepositions (on, beside, in front of, behind)?"
      }
    ]
  },
  "66-71": {
    "stageKey": "66-71",
    "title": "66–71 Month Hearing Risk Questionnaire",
    "targetAge": "66–71 months old",
    "respondent": "Caregiver",
    "citation": "Lee Jiyoung et al. (2016), “Development of a Hearing Questionnaire for Infant Health Screening”",
    "citationUrl": "https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART002100342",
    "description": "Checks clear pronunciation, hearing soft sounds, conversations with adults, and family history of hearing loss.",
    "questions": [
      {
        "id": 1,
        "text": "Can your child pronounce most vowels and consonants clearly?"
      },
      {
        "id": 2,
        "text": "Does your child understand soft spoken speech well?"
      },
      {
        "id": 3,
        "text": "Can your child easily have conversations with others?"
      },
      {
        "id": 4,
        "text": "Can your child repeat exactly what an adult says?"
      },
      {
        "id": 5,
        "text": "Among parents or relatives, is there anyone with hearing loss from early childhood?"
      }
    ]
  }
};

export const ADOLESCENT_QUESTIONNAIRE: QuestionnaireStage = {
  "stageKey": "adolescent",
  "title": "Adolescent Hearing Screening Questionnaire",
  "targetAge": "Ages 13–18",
  "respondent": "The adolescent",
  "citation": "Sekhar, D. L., Zalewski, T. R., King, T. S., & Paul, I. M. (2014). Current office-based hearing screening questions fail to identify adolescents at risk for hearing loss. Journal of Medical Screening, 21(4), 172–179.",
  "citationUrl": "https://doi.org/10.1177/0969141314551850",
  "description": "Checks hearing difficulties in everyday conversation, classroom settings, and noisy situations.",
  "questions": [
    {
      "id": 1,
      "text": "Do you have difficulty hearing or understanding the other person during phone calls?"
    },
    {
      "id": 2,
      "text": "Is it hard to follow a conversation when two or more people talk at the same time?"
    },
    {
      "id": 3,
      "text": "Have family members or others told you that your TV, smartphone, or computer volume is too loud?"
    },
    {
      "id": 4,
      "text": "Do you have to concentrate harder or strain to understand what others say?"
    },
    {
      "id": 5,
      "text": "Is it hard to hear or understand others when the surroundings are noisy?"
    },
    {
      "id": 6,
      "text": "Do you often ask others to repeat what they said?"
    },
    {
      "id": 7,
      "text": "Do you often feel that others mumble or do not speak clearly?"
    },
    {
      "id": 8,
      "text": "Do you sometimes give an unrelated answer because you misunderstood what was said?"
    },
    {
      "id": 9,
      "text": "Do you have difficulty hearing or understanding women’s or children’s voices?"
    },
    {
      "id": 10,
      "text": "Have you ever had communication problems because you misunderstood what the other person said?"
    },
    {
      "id": 11,
      "text": "During class, can you hear a person sitting next to you when they speak softly?"
    },
    {
      "id": 12,
      "text": "When sitting at the back of the classroom, can you hear the teacher well?"
    },
    {
      "id": 13,
      "text": "Can you understand conversations with friends even in noisy places?"
    }
  ]
};

export const ADULT_QUESTIONNAIRE: QuestionnaireStage = {
  "stageKey": "adult",
  "title": "Adult & Older Adult Hearing Questionnaire (41 items based on KHHIE)",
  "targetAge": "Ages 19 and over",
  "respondent": "Self",
  "citation": "Koo, H.-R., & Kim, J.-S. (2000). Test–retest reliability of the Korean Hearing Handicap Inventory for the Elderly (KHHIE). Korean Journal of Communication Disorders, 5(1), 133–154. + Advisory from Director Hyung-Ho Cho, AI Healthcare Commercialization Support Center, Chonnam National University Hospital",
  "description": "Assesses the social and emotional impact of hearing, the degree of hearing loss, coping, and differences between the ears.",
  "questions": [
    {
      "id": 1,
      "subdomain": "Social and emotional impact",
      "text": "Is it uncomfortable to make phone calls because of your hearing loss?"
    },
    {
      "id": 2,
      "subdomain": "Social and emotional impact",
      "text": "Because of your hearing loss, do you dislike meeting strangers or having visitors at home?"
    },
    {
      "id": 3,
      "subdomain": "Social and emotional impact",
      "text": "Do you avoid meeting relatives, friends, or neighbors?"
    },
    {
      "id": 4,
      "subdomain": "Social and emotional impact",
      "text": "Is it difficult to take part in social gatherings?"
    },
    {
      "id": 5,
      "subdomain": "Social and emotional impact",
      "text": "Do you feel your personality has changed for the worse because of your hearing loss?"
    },
    {
      "id": 6,
      "subdomain": "Social and emotional impact",
      "text": "Is it hard to understand what is said during consultations at hospitals or government offices?"
    },
    {
      "id": 7,
      "subdomain": "Impact of hearing loss",
      "text": "Is it difficult to converse with several people at gatherings or parties?"
    },
    {
      "id": 8,
      "subdomain": "Impact of hearing loss",
      "text": "Does your hearing loss make you irritable or feel foolish?"
    },
    {
      "id": 9,
      "subdomain": "Impact of hearing loss",
      "text": "Is it hard to hear when others whisper or speak softly?"
    },
    {
      "id": 10,
      "subdomain": "Impact of hearing loss",
      "text": "Is it hard to understand the content when watching TV or listening to the radio?"
    },
    {
      "id": 11,
      "subdomain": "Impact of hearing loss",
      "text": "Is it difficult to have a conversation in a restaurant?"
    },
    {
      "id": 12,
      "subdomain": "Impact of hearing loss",
      "text": "Is it hard to follow lectures or sermons in large places such as auditoriums or places of worship?"
    },
    {
      "id": 13,
      "subdomain": "Impact of hearing loss",
      "text": "Is it hard to hear during one-on-one conversations in a large space?"
    },
    {
      "id": 14,
      "subdomain": "Coping with and awareness of hearing loss",
      "text": "When talking with several people, are you afraid of saying the wrong thing because you misheard?"
    },
    {
      "id": 15,
      "subdomain": "Coping with and awareness of hearing loss",
      "text": "Do you feel you do not need help from others even with your hearing loss?"
    },
    {
      "id": 16,
      "subdomain": "Coping with and awareness of hearing loss",
      "text": "Because you cannot hear others well, do you end up talking only about yourself?"
    },
    {
      "id": 17,
      "subdomain": "Coping with and awareness of hearing loss",
      "text": "Do you live confidently and assertively even with hearing loss?"
    },
    {
      "id": 18,
      "subdomain": "Coping with and awareness of hearing loss",
      "text": "Do you dislike telling others that you have hearing loss?"
    },
    {
      "id": 19,
      "subdomain": "Understanding from others and communication",
      "text": "Have family members gotten angry or argued with you because of your hearing loss?"
    },
    {
      "id": 20,
      "subdomain": "Understanding from others and communication",
      "text": "Do you feel tense when talking with family, relatives, or people around you?"
    },
    {
      "id": 21,
      "subdomain": "Understanding from others and communication",
      "text": "Have you argued with people around you because you listen to the TV or radio too loudly?"
    },
    {
      "id": 22,
      "subdomain": "Understanding from others and communication",
      "text": "Do family members or relatives have difficulty hearing and understanding you?"
    },
    {
      "id": 23,
      "subdomain": "Understanding from others and communication",
      "text": "Do your family and relatives understand your hearing loss well?"
    },
    {
      "id": 24,
      "subdomain": "Perception and experience of hearing aids",
      "text": "After wearing a hearing aid, is it uncomfortable that surrounding sounds such as flushing water or clinking dishes seem too loud?"
    },
    {
      "id": 25,
      "subdomain": "Perception and experience of hearing aids",
      "text": "Do you feel wearing a hearing aid makes you look older?"
    },
    {
      "id": 26,
      "subdomain": "Perception and experience of hearing aids",
      "text": "Are you afraid that others will see you wearing a hearing aid?"
    },
    {
      "id": 27,
      "subdomain": "Perception and experience of hearing aids",
      "text": "Do you feel you need to wear a hearing aid because of your hearing loss?"
    },
    {
      "id": 28,
      "subdomain": "Perception and experience of hearing aids",
      "text": "Does it bother you when others talk about you wearing a hearing aid?"
    },
    {
      "id": 29,
      "subdomain": "Perception and experience of hearing aids",
      "text": "Do you feel that others ignore or look down on you when you wear a hearing aid?"
    },
    {
      "id": 30,
      "subdomain": "Perception and experience of hearing aids",
      "text": "Are you dissatisfied with wearing a hearing aid?"
    },
    {
      "id": 31,
      "subdomain": "Difference in hearing between ears",
      "text": "Which ear hears better, the left or the right?",
      "options": [
        "양쪽 비슷함",
        "오른쪽이 더 잘 들림",
        "왼쪽이 더 잘 들림",
        "잘 모르겠음"
      ]
    },
    {
      "id": 32,
      "subdomain": "Difference in hearing between ears",
      "text": "Do you feel there is a hearing problem in your right ear?"
    },
    {
      "id": 33,
      "subdomain": "Difference in hearing between ears",
      "text": "Do you feel there is a hearing problem in your left ear?"
    },
    {
      "id": 34,
      "subdomain": "Difference in hearing between ears",
      "text": "Do you think the degree of hearing loss is similar in both ears?"
    },
    {
      "id": 35,
      "subdomain": "Sound frequency and ear disease history",
      "text": "Do you have difficulty hearing high-pitched sounds? (e.g., women’s or children’s voices)"
    },
    {
      "id": 36,
      "subdomain": "Sound frequency and ear disease history",
      "text": "Do you have difficulty hearing low-to-mid sounds? (e.g., men’s voices, low-pitched instruments)"
    },
    {
      "id": 37,
      "subdomain": "Sound frequency and ear disease history",
      "text": "Have you ever been diagnosed with an ear infection (otitis media)?"
    },
    {
      "id": 38,
      "subdomain": "Sound frequency and ear disease history",
      "text": "Have you ever had a perforated eardrum?"
    },
    {
      "id": 39,
      "subdomain": "Sound frequency and ear disease history",
      "text": "Have you ever had fluid or discharge from your ear?"
    },
    {
      "id": 40,
      "subdomain": "Need for hearing aids",
      "text": "Do you feel that hearing loss makes everyday conversation difficult?"
    },
    {
      "id": 41,
      "subdomain": "Need for hearing aids",
      "text": "Do you think a hearing aid would help with your hearing problem?"
    }
  ]
};
