import { useMemo, useState } from "react"
import EmptyState from "@/components/EmptyState"
import JobCard from "@/components/JobCard"
import JobCardSkeleton from "@/components/JobCardSkeleton"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useApplications } from "@/context/ApplicationsContext"
import useFranceJobs, { CITIES, DISTANCES } from "@/hooks/useFranceJobs"
import useRemoteJobs from "@/hooks/useRemoteJobs"

const selectClass =
  "h-8 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

function ExploreJobsPage() {
  // Two lists: live jobs in France, and remote jobs from Remotive
  const [tab, setTab] = useState("france")
  const france = useFranceJobs()
  const remote = useRemoteJobs()
  const { applications, addApplication } = useApplications()

  // The France search form. It only searches when you press "Search".
  const [keywords, setKeywords] = useState(france.search.keywords)
  const [commune, setCommune] = useState(france.search.commune)
  const [distance, setDistance] = useState(france.search.distance)

  // Filters on the list that is already loaded
  const [searchText, setSearchText] = useState("")
  const [jobType, setJobType] = useState("All")

  const current = tab === "france" ? france : remote
  const { jobs, isLoading, error } = current

  const jobTypes = useMemo(
    () => [...new Set(jobs.map((job) => job.job_type).filter(Boolean))],
    [jobs],
  )

  const visibleJobs = useMemo(() => {
    const search = searchText.trim().toLowerCase()
    return jobs
      .filter((job) => jobType === "All" || job.job_type === jobType)
      .filter(
        (job) =>
          job.title.toLowerCase().includes(search) ||
          job.company_name.toLowerCase().includes(search),
      )
  }, [jobs, searchText, jobType])

  const savedJobIds = useMemo(
    () => new Set(applications.filter((app) => app.jobId).map((app) => app.jobId)),
    [applications],
  )

  function changeTab(newTab) {
    setTab(newTab)
    setSearchText("")
    setJobType("All")
  }

  function handleFranceSearch(event) {
    event.preventDefault()
    if (keywords.trim() === "") return
    setJobType("All")
    france.setSearch({ keywords: keywords.trim(), commune, distance: Number(distance) })
  }

  function handleSave(job) {
    addApplication({
      company: job.company_name,
      role: job.title,
      dateApplied: new Date().toLocaleDateString("en-CA"),
      link: job.url,
      jobId: job.id,
    })
  }

  function retry() {
    if (tab === "france") {
      france.setSearch({ ...france.search })
    } else {
      remote.reload()
    }
  }

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-bold text-opal-800">Explore jobs</h1>
        <p className="mt-1 text-sm text-slate-600">
          Live job offers. Save the ones you like to your tracker.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Job lists">
        <Button
          role="tab"
          aria-selected={tab === "france"}
          variant={tab === "france" ? "default" : "outline"}
          onClick={() => changeTab("france")}
        >
          Jobs in France
        </Button>
        <Button
          role="tab"
          aria-selected={tab === "remote"}
          variant={tab === "remote" ? "default" : "outline"}
          onClick={() => changeTab("remote")}
        >
          Remote worldwide
        </Button>
      </div>

      {tab === "france" && (
        <form
          onSubmit={handleFranceSearch}
          className="grid gap-3 rounded-xl border border-opal-200 bg-white/70 p-4 sm:grid-cols-[1fr_180px_120px_auto] sm:items-end"
        >
          <div className="grid gap-1">
            <Label htmlFor="keywords">Job title or skill (English or French)</Label>
            <Input
              id="keywords"
              value={keywords}
              onChange={(event) => setKeywords(event.target.value)}
              placeholder="For example: web developer"
            />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="city">City</Label>
            <select
              id="city"
              value={commune}
              onChange={(event) => setCommune(event.target.value)}
              className={selectClass}
            >
              {CITIES.map((city) => (
                <option key={city.code} value={city.code}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="distance">Distance</Label>
            <select
              id="distance"
              value={distance}
              onChange={(event) => setDistance(event.target.value)}
              className={selectClass}
            >
              {DISTANCES.map((km) => (
                <option key={km} value={km}>
                  + {km} km
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" disabled={france.isLoading}>
            {france.isLoading ? "Searching…" : "Search"}
          </Button>
        </form>
      )}

      <p className="text-sm text-slate-600">
        {tab === "france" ? (
          <>
            {france.sources.length > 0
              ? `From ${france.sources.join(", ")}, through my `
              : "Through my "}
            <a
              href="https://tideline-silk.vercel.app"
              target="_blank"
              rel="noreferrer"
              className="text-opal-700 underline"
            >
              Tideline
            </a>{" "}
            job API.
          </>
        ) : (
          <>
            Remote jobs provided by{" "}
            <a
              href="https://remotive.com"
              target="_blank"
              rel="noreferrer"
              className="text-opal-700 underline"
            >
              Remotive
            </a>
            .
          </>
        )}
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1">
          <Label htmlFor="jobSearch">Filter by title or company</Label>
          <Input
            id="jobSearch"
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="For example: react"
          />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="jobType">{tab === "france" ? "Contract" : "Job type"}</Label>
          <select
            id="jobType"
            value={jobType}
            onChange={(event) => setJobType(event.target.value)}
            className={selectClass}
          >
            <option value="All">All</option>
            {jobTypes.map((type) => (
              <option key={type} value={type}>
                {type.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <JobCardSkeleton key={index} />
          ))}
        </div>
      )}

      {!isLoading && error !== "" && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-6 text-center"
        >
          <p className="text-red-800">{error}</p>
          <Button className="mt-4" onClick={retry}>
            Try again
          </Button>
        </div>
      )}

      {!isLoading && error === "" && visibleJobs.length === 0 && (
        <EmptyState
          title="No jobs found"
          message={
            tab === "france"
              ? "Try other keywords, another city or a bigger distance."
              : "Try a different search or another job type."
          }
        />
      )}

      {!isLoading && error === "" && visibleJobs.length > 0 && (
        <>
          <p className="text-sm text-slate-600">
            {visibleJobs.length} {visibleJobs.length === 1 ? "job" : "jobs"}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleJobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                isSaved={savedJobIds.has(job.id)}
                onSave={handleSave}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default ExploreJobsPage
