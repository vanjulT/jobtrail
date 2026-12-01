import { useEffect, useState } from "react"

// Live jobs in France, from my Tideline project's job API.
// Tideline collects them from Adzuna, Jooble, company career boards and Arbeitnow,
// and searches in French and English at the same time ("web developer" + "développeur web").
const API_URL = "https://tideline-silk.vercel.app/api/jobs"

// City codes used by the job API (French INSEE codes).
export const CITIES = [
  { code: "06088", name: "Nice" },
  { code: "06004", name: "Antibes" },
  { code: "06029", name: "Cannes" },
  { code: "06152", name: "Valbonne" },
  { code: "06027", name: "Cagnes-sur-Mer" },
  { code: "06069", name: "Grasse" },
  { code: "06083", name: "Menton" },
]

export const DISTANCES = [10, 20, 30, 50, 100]

function formatSalary(min, max) {
  const k = (n) => Math.round(n / 1000)
  if (min && max) return `${k(min)}–${k(max)} k€/year`
  if (max) return `up to ${k(max)} k€/year`
  if (min) return `from ${k(min)} k€/year`
  return ""
}

// Tideline uses other field names than Remotive.
// We convert each job to the Remotive shape, so JobCard can show both kinds the same way.
export function toJobCard(job) {
  return {
    id: job.externalId,
    title: job.title,
    company_name: job.company,
    job_type: job.contract && job.contract !== "—" ? job.contract : "",
    candidate_required_location: job.location,
    salary: formatSalary(job.salaryMin, job.salaryMax),
    publication_date: job.postedAt,
    url: job.url,
    source: job.source,
  }
}

function useFranceJobs() {
  const [search, setSearch] = useState({ keywords: "développeur web", commune: "06088", distance: 30 })
  const [jobs, setJobs] = useState([])
  const [sources, setSources] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")

  // Runs again every time the search changes.
  useEffect(() => {
    const controller = new AbortController()

    async function loadJobs() {
      setIsLoading(true)
      setError("")
      const city = CITIES.find((c) => c.code === search.commune)?.name ?? "Nice"
      const params = new URLSearchParams({
        keywords: search.keywords,
        commune: search.commune,
        city,
        distance: String(search.distance),
      })

      try {
        const response = await fetch(`${API_URL}?${params}`, { signal: controller.signal })
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.error ?? `The server answered with status ${response.status}.`)
        }
        setJobs(data.jobs.map(toJobCard))
        setSources(data.sources)
        setIsLoading(false)
      } catch (err) {
        if (err.name === "AbortError") {
          return
        }
        setError("Could not load the jobs in France. Check your internet connection and try again.")
        setIsLoading(false)
      }
    }

    loadJobs()

    // if the search changes or the page closes before the answer arrives, cancel the request
    return () => controller.abort()
  }, [search])

  return { jobs, sources, isLoading, error, search, setSearch }
}

export default useFranceJobs
