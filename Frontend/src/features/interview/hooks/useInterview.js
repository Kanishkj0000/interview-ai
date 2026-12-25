import { getAllInterviewReports, generateInterviewReport, getInterviewReportById, generateResumePdf } from "../services/interview.api"
import { useContext, useCallback } from "react"
import { InterviewContext } from "../interview.context"


const extractErrorMessage = (error, fallback) => {
    if (error?.response?.data instanceof Blob) {
        return fallback
    }
    return error?.response?.data?.message || error?.message || fallback
}

export const useInterview = () => {

    const context = useContext(InterviewContext)

    if (!context) {
        throw new Error("useInterview must be used within an InterviewProvider")
    }

    const {
        loading,
        setLoading,
        downloadingPdf,
        setDownloadingPdf,
        report,
        setReport,
        reports,
        setReports,
        error,
        setError
    } = context

    const generateReport = useCallback(async ({ jobDescription, selfDescription, resumeFile }) => {
        setLoading(true)
        setError(null)
        try {
            const response = await generateInterviewReport({ jobDescription, selfDescription, resumeFile })
            const createdReport = response?.interviewReport || null
            setReport(createdReport)
            if (createdReport) {
                setReports((prev) => [ createdReport, ...prev.filter((r) => r._id !== createdReport._id) ])
            }
            return { data: createdReport, error: null }
        } catch (err) {
            const message = extractErrorMessage(err, "Failed to generate interview plan. Please try again.")
            setError(message)
            return { data: null, error: message }
        } finally {
            setLoading(false)
        }
    }, [ setLoading, setError, setReport, setReports ])

    const getReportById = useCallback(async (interviewId) => {
        setLoading(true)
        setError(null)
        try {
            const response = await getInterviewReportById(interviewId)
            const fetchedReport = response?.interviewReport || null
            setReport(fetchedReport)
            return { data: fetchedReport, error: null }
        } catch (err) {
            const message = extractErrorMessage(err, "Failed to load interview report.")
            setReport(null)
            setError(message)
            return { data: null, error: message }
        } finally {
            setLoading(false)
        }
    }, [ setLoading, setError, setReport ])

    const getReports = useCallback(async () => {
        try {
            const response = await getAllInterviewReports()
            const list = response?.interviewReports || []
            setReports(list)
            return { data: list, error: null }
        } catch (err) {
            const message = extractErrorMessage(err, "Failed to load recent interview plans.")
            return { data: [], error: message }
        }
    }, [ setReports ])

    const getResumePdf = useCallback(async (interviewReportId) => {
        setDownloadingPdf(true)
        setError(null)
        try {
            const response = await generateResumePdf({ interviewReportId })
            const url = window.URL.createObjectURL(new Blob([ response ], { type: "application/pdf" }))
            const link = document.createElement("a")
            link.href = url
            link.setAttribute("download", `resume_${interviewReportId}.pdf`)
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            window.URL.revokeObjectURL(url)
            return { error: null }
        } catch (err) {
            let message = "Failed to generate resume PDF. Please try again."
            if (err?.response?.data instanceof Blob) {
                try {
                    const text = await err.response.data.text()
                    const parsed = JSON.parse(text)
                    if (parsed?.message) message = parsed.message
                } catch {
                    // keep fallback message
                }
            } else {
                message = extractErrorMessage(err, message)
            }
            setError(message)
            return { error: message }
        } finally {
            setDownloadingPdf(false)
        }
    }, [ setDownloadingPdf, setError ])

    return {
        loading,
        downloadingPdf,
        report,
        reports,
        error,
        setError,
        generateReport,
        getReportById,
        getReports,
        getResumePdf
    }

}